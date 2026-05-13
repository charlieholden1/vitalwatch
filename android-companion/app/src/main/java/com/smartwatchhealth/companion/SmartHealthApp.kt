package com.smartwatchhealth.companion

import android.app.Application
import android.util.Log

/**
 * Application class — minimal entry point.
 * Firebase and WorkManager self-initialize via their ContentProvider initializers,
 * so no manual init is required here.
 */
class SmartHealthApp : Application() {
    override fun onCreate() {
        super.onCreate()
        Log.i("SmartHealthApp", "App started — backend: ${BuildConfig.BACKEND_BASE_URL}")
    }
}
