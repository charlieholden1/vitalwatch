package com.smartwatchhealth.companion

import android.os.Bundle
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity

/**
 * PrivacyPolicyActivity
 *
 * Health Connect requires every app that reads health data to expose a privacy policy
 * via an Activity that handles the action "androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE".
 *
 * This minimal activity satisfies that requirement. For a production app, replace the
 * text with a proper privacy policy explaining what health data you collect and why.
 */
class PrivacyPolicyActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val tv = TextView(this).apply {
            text = """
                Smart Health Companion — Privacy Policy

                This app reads health data from Android Health Connect (steps, heart rate, sleep,
                workouts, blood oxygen, and body temperature) from your Pixel 9 XL and Samsung
                Galaxy Watch 6 Classic.

                Data is synced to your personal backend server and stored in your own Firebase
                Firestore database. Your health data is never shared with third parties.

                The data is used to generate personalized AI health coaching via Gemini 2.5 Flash,
                which you control entirely through your own Google AI API key.

                You may revoke permissions at any time in Health Connect settings.
            """.trimIndent()
            setPadding(48, 48, 48, 48)
            textSize = 14f
        }
        setContentView(tv)
    }
}
