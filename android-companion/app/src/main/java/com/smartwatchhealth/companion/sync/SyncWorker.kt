package com.smartwatchhealth.companion.sync

import android.content.Context
import android.os.Build
import android.util.Log
import androidx.work.*
import com.google.firebase.auth.FirebaseAuth
import com.smartwatchhealth.companion.BuildConfig
import com.smartwatchhealth.companion.api.BackendApiClient
import com.smartwatchhealth.companion.health.HealthConnectManager
import com.smartwatchhealth.companion.model.DeviceInfo
import com.smartwatchhealth.companion.model.HealthSyncPayload
import java.time.Instant
import java.time.ZoneId
import java.time.temporal.ChronoUnit
import java.util.concurrent.TimeUnit

/**
 * SyncWorker
 *
 * WorkManager CoroutineWorker that orchestrates one full sync cycle:
 *   1. Check user is signed in
 *   2. Read today's health data from Health Connect (Pixel sensors + Galaxy Watch 6)
 *   3. Build a payload matching the backend's healthSyncSchema
 *   4. POST to /api/sync/health-data with Firebase ID token
 *
 * Scheduled to run every 30 minutes with Constraints:
 *   - Requires network connectivity (any)
 *
 * The WorkManager scheduler ensures this keeps running even after the app
 * is backgrounded or the phone is restarted.
 */
class SyncWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    companion object {
        private const val TAG = "SyncWorker"
        private const val WORK_NAME = "health_sync_periodic"
        private const val SYNC_INTERVAL_MINUTES = 30L

        /**
         * Schedules (or reschedules) the periodic background sync.
         * Safe to call multiple times — WorkManager deduplicates by work name.
         */
        fun schedule(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()

            val workRequest = PeriodicWorkRequestBuilder<SyncWorker>(
                SYNC_INTERVAL_MINUTES, TimeUnit.MINUTES,
                // Flex window: allow up to 10 min flex so battery isn't wasted
                10, TimeUnit.MINUTES,
            )
                .setConstraints(constraints)
                .setBackoffCriteria(
                    BackoffPolicy.EXPONENTIAL,
                    WorkRequest.MIN_BACKOFF_MILLIS,
                    TimeUnit.MILLISECONDS,
                )
                .addTag("health_sync")
                .build()

            WorkManager.getInstance(context).enqueueUniquePeriodicWork(
                WORK_NAME,
                ExistingPeriodicWorkPolicy.KEEP,  // Don't replace if already scheduled
                workRequest,
            )
            Log.i(TAG, "Periodic sync scheduled every ${SYNC_INTERVAL_MINUTES}min")
        }

        /**
         * Triggers an immediate one-shot sync (e.g., on user tap).
         */
        fun runNow(context: Context) {
            val constraints = Constraints.Builder()
                .setRequiredNetworkType(NetworkType.CONNECTED)
                .build()

            val workRequest = OneTimeWorkRequestBuilder<SyncWorker>()
                .setConstraints(constraints)
                .addTag("health_sync_manual")
                .build()

            WorkManager.getInstance(context).enqueue(workRequest)
            Log.i(TAG, "Manual one-time sync enqueued")
        }

        /** Cancels all scheduled sync work. */
        fun cancel(context: Context) {
            WorkManager.getInstance(context).cancelUniqueWork(WORK_NAME)
        }
    }

    // ── Worker execution ──────────────────────────────────────────────────────

    override suspend fun doWork(): Result {
        Log.i(TAG, "▶ Sync started")

        // 1. Require authenticated user
        val user = FirebaseAuth.getInstance().currentUser
        if (user == null) {
            Log.w(TAG, "No signed-in user — skipping sync")
            return Result.success()   // Not a failure; user just needs to sign in first
        }

        val healthConnectManager = HealthConnectManager(applicationContext)

        // 2. Check Health Connect availability
        if (!healthConnectManager.isAvailable()) {
            Log.w(TAG, "Health Connect not available on this device")
            return Result.failure()
        }

        // 3. Check permissions
        val grantedPerms = healthConnectManager.getGrantedPermissions()
        Log.i(TAG, "Granted permissions (${grantedPerms.size}): $grantedPerms")
        Log.i(TAG, "Required: ${HealthConnectManager.REQUIRED_PERMISSIONS}")
        if (!healthConnectManager.hasAllPermissions()) {
            Log.w(TAG, "Missing Health Connect permissions — user needs to grant them in the app")
            return Result.success()   // Not retryable; user action required
        }

        // 4. Read today's data
        val startOfDay = Instant.now()
            .atZone(ZoneId.systemDefault())
            .toLocalDate()
            .atStartOfDay(ZoneId.systemDefault())
            .toInstant()

        val now = Instant.now()

        val metrics = try {
            healthConnectManager.readHealthMetrics(startOfDay, now)
        } catch (e: Exception) {
            Log.e(TAG, "Failed to read health metrics: ${e.message}", e)
            return Result.retry()
        }
        Log.i(TAG, "Metrics read — steps=${metrics.steps?.count}, " +
                "hrReadings=${metrics.heartRate?.size}, " +
                "sleep=${metrics.sleep?.totalMinutes}min, " +
                "workouts=${metrics.workouts?.size}, " +
                "spo2=${metrics.bloodOxygen?.size} readings")

        // 5. Build payload
        val payload = HealthSyncPayload(
            deviceInfo = DeviceInfo(
                model      = "Pixel 9 XL",
                watchModel = "Samsung Galaxy Watch 6 Classic",
                osVersion  = "Android ${Build.VERSION.RELEASE} (API ${Build.VERSION.SDK_INT})",
                appVersion = BuildConfig.VERSION_NAME,
            ),
            timestamp = now.toString(),   // ISO-8601
            metrics   = metrics,
        )

        // 6. POST to backend
        return try {
            val response = BackendApiClient.api.syncHealthData(payload)

            if (response.isSuccessful) {
                val preview = response.body()?.summaryPreview
                Log.i(TAG, "✅ Sync successful — steps=${preview?.steps}, " +
                        "hrAvg=${preview?.heartRateAvg}, sleep=${preview?.sleepMinutes}min")
                Result.success()
            } else {
                val errorBody = response.errorBody()?.string()
                Log.e(TAG, "Sync failed HTTP ${response.code()}: $errorBody")
                // 4xx = don't retry (bad payload or auth); 5xx = retry
                if (response.code() in 500..599) Result.retry() else Result.failure()
            }
        } catch (e: Exception) {
            Log.e(TAG, "Network error during sync: ${e.message}", e)
            Result.retry()  // Network issues are transient
        }
    }
}
