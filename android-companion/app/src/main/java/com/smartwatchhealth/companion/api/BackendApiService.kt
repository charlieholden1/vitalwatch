package com.smartwatchhealth.companion.api

import android.util.Log
import com.google.firebase.auth.FirebaseAuth
import com.smartwatchhealth.companion.BuildConfig
import com.smartwatchhealth.companion.model.HealthSyncPayload
import com.smartwatchhealth.companion.model.SyncResponse
import kotlinx.coroutines.tasks.await
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Response
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import java.util.concurrent.TimeUnit

// ── Retrofit interface ────────────────────────────────────────────────────────

interface SmartHealthApi {
    @POST("api/sync/health-data")
    suspend fun syncHealthData(@Body payload: HealthSyncPayload): Response<SyncResponse>

    @GET("api/sync/status")
    suspend fun getSyncStatus(): Response<Map<String, Any>>

    @GET("health")
    suspend fun ping(): Response<Map<String, Any>>
}

// ── Firebase auth interceptor ─────────────────────────────────────────────────

/**
 * OkHttp interceptor that automatically attaches a fresh Firebase ID token
 * to every request as `Authorization: Bearer <token>`.
 *
 * Tokens are valid for 1 hour; Firebase SDK handles refresh internally.
 */
private class FirebaseAuthInterceptor : Interceptor {
    override fun intercept(chain: Interceptor.Chain): okhttp3.Response {
        val token = runCatching {
            // This is a blocking call inside an OkHttp interceptor.
            // WorkManager runs on a background thread so this is safe.
            val user = FirebaseAuth.getInstance().currentUser
                ?: throw IllegalStateException("User not signed in")
            // getIdToken(false) returns cached token; true forces refresh
            val result = com.google.android.gms.tasks.Tasks.await(user.getIdToken(false))
            result.token ?: throw IllegalStateException("Token was null")
        }.getOrElse { e ->
            Log.e("FirebaseAuthInterceptor", "Failed to get ID token: ${e.message}")
            return chain.proceed(chain.request())  // proceed without auth; server will 401
        }

        val request = chain.request().newBuilder()
            .addHeader("Authorization", "Bearer $token")
            .build()
        return chain.proceed(request)
    }
}

// ── Retrofit client factory ───────────────────────────────────────────────────

object BackendApiClient {

    private const val TAG = "BackendApiClient"

    val api: SmartHealthApi by lazy { buildApi() }

    private fun buildApi(): SmartHealthApi {
        val logging = HttpLoggingInterceptor { msg -> Log.d(TAG, msg) }.apply {
            level = if (BuildConfig.DEBUG)
                HttpLoggingInterceptor.Level.BODY
            else
                HttpLoggingInterceptor.Level.NONE
        }

        val okHttp = OkHttpClient.Builder()
            .addInterceptor(FirebaseAuthInterceptor())
            .addInterceptor(logging)
            .connectTimeout(30, TimeUnit.SECONDS)
            .readTimeout(60, TimeUnit.SECONDS)
            .writeTimeout(60, TimeUnit.SECONDS)
            .build()

        return Retrofit.Builder()
            .baseUrl(BuildConfig.BACKEND_BASE_URL.trimEnd('/') + "/")
            .client(okHttp)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(SmartHealthApi::class.java)
    }

    /**
     * Pings the backend health check endpoint. Returns true if reachable.
     */
    suspend fun isBackendReachable(): Boolean {
        return try {
            api.ping().isSuccessful
        } catch (e: Exception) {
            Log.w(TAG, "Backend ping failed: ${e.message}")
            false
        }
    }
}
