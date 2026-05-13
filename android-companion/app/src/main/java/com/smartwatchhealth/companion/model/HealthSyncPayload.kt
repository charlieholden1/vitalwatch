package com.smartwatchhealth.companion.model

import com.google.gson.annotations.SerializedName

/**
 * Root payload sent to POST /api/sync/health-data.
 * Shape must match the backend's healthSyncSchema (middleware/validate.js).
 */
data class HealthSyncPayload(
    @SerializedName("deviceInfo")  val deviceInfo: DeviceInfo,
    @SerializedName("timestamp")   val timestamp: String,     // ISO-8601
    @SerializedName("metrics")     val metrics: HealthMetrics,
)

data class DeviceInfo(
    @SerializedName("model")       val model: String,         // "Pixel 9 XL"
    @SerializedName("watchModel")  val watchModel: String?,   // "Samsung Galaxy Watch 6 Classic"
    @SerializedName("osVersion")   val osVersion: String?,
    @SerializedName("appVersion")  val appVersion: String?,
)

data class HealthMetrics(
    @SerializedName("steps")           val steps: StepsMetric?,
    @SerializedName("heartRate")       val heartRate: List<HeartRateReading>?,
    @SerializedName("sleep")           val sleep: SleepMetric?,
    @SerializedName("calories")        val calories: CaloriesMetric?,
    @SerializedName("workouts")        val workouts: List<WorkoutRecord>?,
    @SerializedName("bloodOxygen")     val bloodOxygen: List<BloodOxygenReading>?,
    @SerializedName("stress")          val stress: List<StressReading>?,
    @SerializedName("bodyTemperature") val bodyTemperature: List<BodyTempReading>?,
)

// ── Individual metric types ───────────────────────────────────────────────────

data class StepsMetric(
    @SerializedName("count")     val count: Long,
    @SerializedName("startTime") val startTime: String?,   // ISO-8601
    @SerializedName("endTime")   val endTime: String?,
)

data class HeartRateReading(
    @SerializedName("bpm")  val bpm: Long,
    @SerializedName("time") val time: String,              // ISO-8601
    @SerializedName("type") val type: String = "unknown",  // "resting"|"active"|"max"|"unknown"
)

data class SleepMetric(
    @SerializedName("startTime")    val startTime: String,   // ISO-8601
    @SerializedName("endTime")      val endTime: String,
    @SerializedName("totalMinutes") val totalMinutes: Long?,
    @SerializedName("stages")       val stages: List<SleepStage>?,
)

data class SleepStage(
    @SerializedName("stage")     val stage: String,     // "awake"|"light"|"deep"|"rem"
    @SerializedName("startTime") val startTime: String,
    @SerializedName("endTime")   val endTime: String,
)

data class CaloriesMetric(
    @SerializedName("active")    val active: Double?,
    @SerializedName("total")     val total: Double?,
    @SerializedName("startTime") val startTime: String?,
    @SerializedName("endTime")   val endTime: String?,
)

data class WorkoutRecord(
    @SerializedName("type")            val type: String,          // e.g. "running"
    @SerializedName("startTime")       val startTime: String,
    @SerializedName("endTime")         val endTime: String,
    @SerializedName("durationMinutes") val durationMinutes: Long?,
    @SerializedName("calories")        val calories: Double?,
    @SerializedName("avgHeartRate")    val avgHeartRate: Double?,
    @SerializedName("maxHeartRate")    val maxHeartRate: Double?,
    @SerializedName("distance")        val distance: Double?,      // meters
)

data class BloodOxygenReading(
    @SerializedName("percentage") val percentage: Double,
    @SerializedName("time")       val time: String,
)

data class StressReading(
    @SerializedName("level") val level: Int,    // 0–100
    @SerializedName("time")  val time: String,
)

data class BodyTempReading(
    @SerializedName("celsius") val celsius: Double,
    @SerializedName("time")    val time: String,
)

// ── API response wrapper ──────────────────────────────────────────────────────

data class SyncResponse(
    @SerializedName("message")        val message: String?,
    @SerializedName("syncId")         val syncId: String?,
    @SerializedName("date")           val date: String?,
    @SerializedName("summaryPreview") val summaryPreview: SummaryPreview?,
    @SerializedName("error")          val error: String?,
)

data class SummaryPreview(
    @SerializedName("steps")        val steps: Long?,
    @SerializedName("heartRateAvg") val heartRateAvg: Double?,
    @SerializedName("sleepMinutes") val sleepMinutes: Long?,
    @SerializedName("workouts")     val workouts: Int?,
)
