package com.smartwatchhealth.companion.health

import android.content.Context
import android.os.Build
import android.util.Log
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.BodyTemperatureRecord
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.HeartRateRecord
import androidx.health.connect.client.records.OxygenSaturationRecord
import androidx.health.connect.client.records.SleepSessionRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.TotalCaloriesBurnedRecord
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import com.smartwatchhealth.companion.model.*
import java.time.Instant
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import java.time.format.DateTimeFormatter

/**
 * HealthConnectManager
 *
 * Reads all health data types for a given day from Android Health Connect.
 *
 * Data sources on Pixel 9 XL:
 *   - Built-in sensors (steps, GPS, etc.)
 *   - Samsung Galaxy Watch 6 Classic → syncs via Samsung Health → writes to Health Connect
 *     (sleep stages, heart rate, SpO2, body temperature, workouts all flow this way)
 *
 * Samsung Health writes to Health Connect automatically when:
 *   1. Samsung Health is installed on the Pixel
 *   2. Galaxy Watch 6 is paired and synced
 *   3. Samsung Health has been granted Health Connect write permissions
 *      (prompt appears first time Samsung Health is opened after pairing)
 */
class HealthConnectManager(private val context: Context) {

    private val client: HealthConnectClient by lazy {
        HealthConnectClient.getOrCreate(context)
    }

    companion object {
        private const val TAG = "HealthConnectManager"
        private val ISO_FORMATTER = DateTimeFormatter.ISO_INSTANT

        /**
         * Core permissions — must be granted for the app to function.
         * If any of these are denied, we prompt the user again.
         */
        val REQUIRED_PERMISSIONS = setOf(
            HealthPermission.getReadPermission(StepsRecord::class),
            HealthPermission.getReadPermission(HeartRateRecord::class),
            HealthPermission.getReadPermission(SleepSessionRecord::class),
            HealthPermission.getReadPermission(ExerciseSessionRecord::class),
            HealthPermission.getReadPermission(TotalCaloriesBurnedRecord::class),
            HealthPermission.getReadPermission(ActiveCaloriesBurnedRecord::class),
        )

        /**
         * Optional permissions — nice to have but the app works without them.
         * SpO2 and body temperature depend on Galaxy Watch 6 data availability.
         */
        val OPTIONAL_PERMISSIONS = setOf(
            HealthPermission.getReadPermission(OxygenSaturationRecord::class),
            HealthPermission.getReadPermission(BodyTemperatureRecord::class),
        )

        /** All permissions to request at once (core + optional). */
        val ALL_PERMISSIONS = REQUIRED_PERMISSIONS + OPTIONAL_PERMISSIONS
    }

    // ── Availability ──────────────────────────────────────────────────────────

    /**
     * Returns true if Health Connect is installed and available on this device.
     * On Android 14+ (Pixel 9 XL), Health Connect is built-in.
     */
    fun isAvailable(): Boolean {
        return when (HealthConnectClient.getSdkStatus(context)) {
            HealthConnectClient.SDK_AVAILABLE -> true
            else -> false
        }
    }

    /**
     * Returns the set of Health Connect permissions that this app has been granted.
     */
    suspend fun getGrantedPermissions(): Set<String> {
        return client.permissionController.getGrantedPermissions()
    }

    /**
     * Returns true if the core required permissions have been granted.
     * Optional permissions (SpO2, body temp) are checked separately and silently skipped if missing.
     */
    suspend fun hasAllPermissions(): Boolean {
        val granted = getGrantedPermissions()
        return REQUIRED_PERMISSIONS.all { it in granted }
    }

    // ── Main data-reading entry point ─────────────────────────────────────────

    /**
     * Reads all available health metrics for a given time window.
     * Typically called with [startOfDay, now] to capture today's data.
     *
     * Missing data types are silently skipped (returns null for that metric).
     */
    suspend fun readHealthMetrics(
        startTime: Instant = startOfToday(),
        endTime: Instant = Instant.now(),
    ): HealthMetrics {
        Log.d(TAG, "Reading health data: ${fmt(startTime)} → ${fmt(endTime)}")

        return HealthMetrics(
            steps          = readSteps(startTime, endTime),
            heartRate      = readHeartRate(startTime, endTime),
            sleep          = readSleep(startTime, endTime),
            calories       = readCalories(startTime, endTime),
            workouts       = readWorkouts(startTime, endTime),
            bloodOxygen    = readBloodOxygen(startTime, endTime),
            stress         = null,   // Not a standard Health Connect type; Samsung Health
                                     // doesn't expose stress scores via the public HC API.
                                     // The backend handles missing stress gracefully.
            bodyTemperature = readBodyTemperature(startTime, endTime),
        )
    }

    // ── Steps ─────────────────────────────────────────────────────────────────

    private suspend fun readSteps(start: Instant, end: Instant): StepsMetric? {
        return try {
            val response = client.readRecords(
                ReadRecordsRequest(
                    recordType = StepsRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(start, end),
                )
            )
            val total = response.records.sumOf { it.count }
            if (total == 0L) null
            else StepsMetric(
                count = total,
                startTime = fmt(start),
                endTime = fmt(end),
            )
        } catch (e: Exception) {
            Log.w(TAG, "Failed to read steps: ${e.message}")
            null
        }
    }

    // ── Heart rate ────────────────────────────────────────────────────────────

    private suspend fun readHeartRate(start: Instant, end: Instant): List<HeartRateReading>? {
        return try {
            val response = client.readRecords(
                ReadRecordsRequest(
                    recordType = HeartRateRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(start, end),
                )
            )
            val readings = response.records.flatMap { record ->
                record.samples.map { sample ->
                    HeartRateReading(
                        bpm  = sample.beatsPerMinute,
                        time = fmt(sample.time),
                        type = "unknown",
                    )
                }
            }
            readings.ifEmpty { null }
        } catch (e: Exception) {
            Log.w(TAG, "Failed to read heart rate: ${e.message}")
            null
        }
    }

    // ── Sleep ─────────────────────────────────────────────────────────────────

    /**
     * Reads sleep sessions.  Galaxy Watch 6 Classic writes detailed stage data
     * (light, deep, REM, awake) via Samsung Health into Health Connect.
     *
     * We look back 24 hours before [start] to catch last night's sleep session,
     * which typically starts before midnight.
     */
    private suspend fun readSleep(start: Instant, end: Instant): SleepMetric? {
        return try {
            // Extend lookback so we capture sleep that started the night before
            val sleepStart = start.minus(12, ChronoUnit.HOURS)
            val response = client.readRecords(
                ReadRecordsRequest(
                    recordType = SleepSessionRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(sleepStart, end),
                )
            )

            // Pick the longest sleep session in the window (most likely last night)
            val session = response.records.maxByOrNull { record ->
                ChronoUnit.MINUTES.between(record.startTime, record.endTime)
            } ?: return null

            val totalMinutes = ChronoUnit.MINUTES.between(session.startTime, session.endTime)

            val stages = session.stages.mapNotNull { stage ->
                val stageName = when (stage.stage) {
                    SleepSessionRecord.STAGE_TYPE_AWAKE      -> "awake"
                    SleepSessionRecord.STAGE_TYPE_LIGHT      -> "light"
                    SleepSessionRecord.STAGE_TYPE_DEEP       -> "deep"
                    SleepSessionRecord.STAGE_TYPE_REM        -> "rem"
                    SleepSessionRecord.STAGE_TYPE_SLEEPING   -> "light" // generic "asleep" → light
                    SleepSessionRecord.STAGE_TYPE_OUT_OF_BED -> "awake"
                    else -> null  // STAGE_TYPE_UNKNOWN — skip
                }
                stageName?.let {
                    SleepStage(
                        stage     = it,
                        startTime = fmt(stage.startTime),
                        endTime   = fmt(stage.endTime),
                    )
                }
            }

            SleepMetric(
                startTime    = fmt(session.startTime),
                endTime      = fmt(session.endTime),
                totalMinutes = totalMinutes,
                stages       = stages.ifEmpty { null },
            )
        } catch (e: Exception) {
            Log.w(TAG, "Failed to read sleep: ${e.message}")
            null
        }
    }

    // ── Calories ──────────────────────────────────────────────────────────────

    private suspend fun readCalories(start: Instant, end: Instant): CaloriesMetric? {
        return try {
            val activeResponse = client.readRecords(
                ReadRecordsRequest(
                    recordType = ActiveCaloriesBurnedRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(start, end),
                )
            )
            val totalResponse = client.readRecords(
                ReadRecordsRequest(
                    recordType = TotalCaloriesBurnedRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(start, end),
                )
            )

            val active = activeResponse.records.sumOf { it.energy.inKilocalories }
            val total  = totalResponse.records.sumOf  { it.energy.inKilocalories }

            if (active == 0.0 && total == 0.0) return null

            CaloriesMetric(
                active    = active.takeIf { it > 0 },
                total     = total.takeIf  { it > 0 },
                startTime = fmt(start),
                endTime   = fmt(end),
            )
        } catch (e: Exception) {
            Log.w(TAG, "Failed to read calories: ${e.message}")
            null
        }
    }

    // ── Workouts ──────────────────────────────────────────────────────────────

    private suspend fun readWorkouts(start: Instant, end: Instant): List<WorkoutRecord>? {
        return try {
            val response = client.readRecords(
                ReadRecordsRequest(
                    recordType = ExerciseSessionRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(start, end),
                )
            )

            val workouts = response.records.map { record ->
                val durationMinutes = ChronoUnit.MINUTES.between(record.startTime, record.endTime)

                // Compute HR stats from any embedded HR samples if available
                val hrSamples = record.exerciseRouteResult
                    ?.let { null }  // route result doesn't contain HR; HR comes from separate records
                    ?: emptyList<Long>()

                WorkoutRecord(
                    type            = exerciseTypeToString(record.exerciseType),
                    startTime       = fmt(record.startTime),
                    endTime         = fmt(record.endTime),
                    durationMinutes = durationMinutes,
                    calories        = null,   // pulled separately via CaloriesBurnedRecord
                    avgHeartRate    = null,   // will be enriched by HeartRate records overlap
                    maxHeartRate    = null,
                    distance        = null,
                )
            }
            workouts.ifEmpty { null }
        } catch (e: Exception) {
            Log.w(TAG, "Failed to read workouts: ${e.message}")
            null
        }
    }

    // ── Blood oxygen (SpO2) ───────────────────────────────────────────────────

    private suspend fun readBloodOxygen(start: Instant, end: Instant): List<BloodOxygenReading>? {
        return try {
            val response = client.readRecords(
                ReadRecordsRequest(
                    recordType = OxygenSaturationRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(start, end),
                )
            )
            val readings = response.records.map { record ->
                BloodOxygenReading(
                    percentage = record.percentage.value,
                    time       = fmt(record.time),
                )
            }
            readings.ifEmpty { null }
        } catch (e: Exception) {
            Log.w(TAG, "Failed to read SpO2: ${e.message}")
            null
        }
    }

    // ── Body temperature ──────────────────────────────────────────────────────

    private suspend fun readBodyTemperature(start: Instant, end: Instant): List<BodyTempReading>? {
        return try {
            val response = client.readRecords(
                ReadRecordsRequest(
                    recordType = BodyTemperatureRecord::class,
                    timeRangeFilter = TimeRangeFilter.between(start, end),
                )
            )
            val readings = response.records.map { record ->
                BodyTempReading(
                    celsius = record.temperature.inCelsius,
                    time    = fmt(record.time),
                )
            }
            readings.ifEmpty { null }
        } catch (e: Exception) {
            Log.w(TAG, "Failed to read body temperature: ${e.message}")
            null
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private fun fmt(instant: Instant): String = ISO_FORMATTER.format(instant)

    private fun startOfToday(): Instant {
        return Instant.now()
            .atZone(ZoneId.systemDefault())
            .toLocalDate()
            .atStartOfDay(ZoneId.systemDefault())
            .toInstant()
    }

    /**
     * Maps Health Connect ExerciseSessionRecord exercise type constants to
     * human-readable strings that the backend stores and Gemini can reason about.
     */
    private fun exerciseTypeToString(type: Int): String = when (type) {
        ExerciseSessionRecord.EXERCISE_TYPE_RUNNING                    -> "running"
        ExerciseSessionRecord.EXERCISE_TYPE_WALKING                    -> "walking"
        ExerciseSessionRecord.EXERCISE_TYPE_BIKING                      -> "cycling"
        ExerciseSessionRecord.EXERCISE_TYPE_BIKING_STATIONARY          -> "stationary_cycling"
        ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_POOL              -> "swimming"
        ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_OPEN_WATER        -> "open_water_swimming"
        ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING          -> "strength_training"
        ExerciseSessionRecord.EXERCISE_TYPE_YOGA                       -> "yoga"
        ExerciseSessionRecord.EXERCISE_TYPE_HIKING                     -> "hiking"
        ExerciseSessionRecord.EXERCISE_TYPE_ELLIPTICAL                 -> "elliptical"
        ExerciseSessionRecord.EXERCISE_TYPE_ROWING_MACHINE             -> "rowing"
        ExerciseSessionRecord.EXERCISE_TYPE_STAIR_CLIMBING             -> "stair_climbing"
        ExerciseSessionRecord.EXERCISE_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING -> "hiit"
        ExerciseSessionRecord.EXERCISE_TYPE_PILATES                    -> "pilates"
        ExerciseSessionRecord.EXERCISE_TYPE_DANCING                    -> "dancing"
        ExerciseSessionRecord.EXERCISE_TYPE_BASKETBALL                 -> "basketball"
        ExerciseSessionRecord.EXERCISE_TYPE_SOCCER                     -> "soccer"
        ExerciseSessionRecord.EXERCISE_TYPE_TENNIS                     -> "tennis"
        ExerciseSessionRecord.EXERCISE_TYPE_GOLF                       -> "golf"
        ExerciseSessionRecord.EXERCISE_TYPE_MARTIAL_ARTS               -> "martial_arts"
        ExerciseSessionRecord.EXERCISE_TYPE_EXERCISE_CLASS             -> "exercise_class"
        else                                                           -> "workout"
    }
}
