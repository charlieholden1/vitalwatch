package com.smartwatchhealth.companion

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.util.Log
import android.view.View
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.lifecycle.lifecycleScope
import com.google.android.gms.auth.api.signin.GoogleSignIn
import com.google.android.gms.auth.api.signin.GoogleSignInOptions
import com.google.android.gms.common.api.ApiException
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.auth.FirebaseUser
import com.google.firebase.auth.GoogleAuthProvider
import com.smartwatchhealth.companion.api.BackendApiClient
import com.smartwatchhealth.companion.databinding.ActivityMainBinding
import com.smartwatchhealth.companion.health.HealthConnectManager
import com.smartwatchhealth.companion.sync.SyncWorker
import kotlinx.coroutines.launch
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter

/**
 * MainActivity
 *
 * The companion app's single screen. Handles:
 *   1. Google Sign-In → Firebase Auth
 *   2. Health Connect permission request
 *   3. Background sync scheduling (WorkManager)
 *   4. Manual "Sync Now" button
 *   5. Status display (last sync, data preview)
 */
class MainActivity : AppCompatActivity() {

    companion object {
        private const val TAG = "MainActivity"
        private const val RC_SIGN_IN = 9001
    }

    private lateinit var binding: ActivityMainBinding
    private lateinit var auth: FirebaseAuth
    private lateinit var healthConnectManager: HealthConnectManager

    // ── Permission request launcher ───────────────────────────────────────────

    private val permissionLauncher = registerForActivityResult(
        PermissionController.createRequestPermissionResultContract()
    ) { granted ->
        val coreGranted = HealthConnectManager.REQUIRED_PERMISSIONS.all { it in granted }
        if (coreGranted) {
            val missingOptional = HealthConnectManager.OPTIONAL_PERMISSIONS - granted
            if (missingOptional.isNotEmpty()) {
                Log.i(TAG, "Core permissions granted. Optional missing (SpO2/temp): $missingOptional")
            }
            onPermissionsGranted()
        } else {
            val missingCore = HealthConnectManager.REQUIRED_PERMISSIONS - granted
            Log.w(TAG, "Missing core permissions: $missingCore")
            showStatus("⚠️ Core permissions were denied.\n\nPlease grant ALL permissions when the Health Connect screen appears. Tap 'Grant Permissions' to try again.")
            binding.btnGrantPermissions.visibility = View.VISIBLE
        }
    }

    // ── Lifecycle ─────────────────────────────────────────────────────────────

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        binding = ActivityMainBinding.inflate(layoutInflater)
        setContentView(binding.root)

        auth = FirebaseAuth.getInstance()
        healthConnectManager = HealthConnectManager(this)

        setupClickListeners()
        checkHealthConnectAvailability()
    }

    override fun onStart() {
        super.onStart()
        // Refresh UI based on current auth state
        updateUiForUser(auth.currentUser)
    }

    // ── Setup ─────────────────────────────────────────────────────────────────

    private fun setupClickListeners() {
        binding.btnSignIn.setOnClickListener { startGoogleSignIn() }
        binding.btnSignOut.setOnClickListener { signOut() }
        binding.btnGrantPermissions.setOnClickListener { requestHealthConnectPermissions() }
        binding.btnSyncNow.setOnClickListener { triggerManualSync() }
        binding.btnOpenHealthConnect.setOnClickListener { openHealthConnectSettings() }
    }

    private fun checkHealthConnectAvailability() {
        when (HealthConnectClient.getSdkStatus(this)) {
            HealthConnectClient.SDK_AVAILABLE -> {
                binding.tvHealthConnectStatus.text = "✅ Health Connect: Available"
            }
            HealthConnectClient.SDK_UNAVAILABLE_PROVIDER_UPDATE_REQUIRED -> {
                binding.tvHealthConnectStatus.text = "⚠️ Health Connect needs updating"
                binding.btnOpenHealthConnect.visibility = View.VISIBLE
            }
            else -> {
                binding.tvHealthConnectStatus.text = "❌ Health Connect not available on this device"
            }
        }
    }

    // ── Auth ──────────────────────────────────────────────────────────────────

    private fun startGoogleSignIn() {
        val gso = GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN)
            .requestIdToken(getString(R.string.default_web_client_id))
            .requestEmail()
            .build()

        val googleSignInClient = GoogleSignIn.getClient(this, gso)
        startActivityForResult(googleSignInClient.signInIntent, RC_SIGN_IN)
    }

    @Deprecated("Deprecated in Java")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode == RC_SIGN_IN) {
            val task = GoogleSignIn.getSignedInAccountFromIntent(data)
            try {
                val account = task.getResult(ApiException::class.java)
                firebaseAuthWithGoogle(account.idToken!!)
            } catch (e: ApiException) {
                Log.w(TAG, "Google sign-in failed: ${e.statusCode} ${e.message}")
                showStatus("Sign-in failed. Please try again.")
            }
        }
    }

    private fun firebaseAuthWithGoogle(idToken: String) {
        val credential = GoogleAuthProvider.getCredential(idToken, null)
        auth.signInWithCredential(credential)
            .addOnSuccessListener { result ->
                Log.i(TAG, "Firebase sign-in successful: ${result.user?.email}")
                updateUiForUser(result.user)
                requestHealthConnectPermissions()
            }
            .addOnFailureListener { e ->
                Log.e(TAG, "Firebase auth failed: ${e.message}")
                showStatus("Authentication failed: ${e.message}")
            }
    }

    private fun signOut() {
        auth.signOut()
        SyncWorker.cancel(this)
        updateUiForUser(null)
        showStatus("Signed out. Background sync stopped.")
    }

    private fun updateUiForUser(user: FirebaseUser?) {
        if (user != null) {
            binding.tvUserInfo.text = "Signed in: ${user.email}"
            binding.btnSignIn.visibility = View.GONE
            binding.btnSignOut.visibility = View.VISIBLE
            binding.cardSyncControls.visibility = View.VISIBLE
            checkAndShowPermissionsButton()
        } else {
            binding.tvUserInfo.text = "Not signed in"
            binding.btnSignIn.visibility = View.VISIBLE
            binding.btnSignOut.visibility = View.GONE
            binding.cardSyncControls.visibility = View.GONE
            showStatus("Sign in with your Google account to start syncing health data.")
        }
    }

    // ── Health Connect Permissions ────────────────────────────────────────────

    private fun checkAndShowPermissionsButton() {
        lifecycleScope.launch {
            if (!healthConnectManager.hasAllPermissions()) {
                binding.btnGrantPermissions.visibility = View.VISIBLE
                showStatus("Grant Health Connect permissions to enable data sync.")
            } else {
                binding.btnGrantPermissions.visibility = View.GONE
                onPermissionsGranted()
            }
        }
    }

    private fun requestHealthConnectPermissions() {
        permissionLauncher.launch(HealthConnectManager.ALL_PERMISSIONS)
    }

    private fun onPermissionsGranted() {
        binding.btnGrantPermissions.visibility = View.GONE
        binding.btnSyncNow.isEnabled = true

        // Schedule background sync
        SyncWorker.schedule(this)
        showStatus("✅ All set! Background sync scheduled every 30 minutes.\n\nMake sure your Galaxy Watch 6 is paired and Samsung Health is installed.")
    }

    // ── Sync ──────────────────────────────────────────────────────────────────

    private fun triggerManualSync() {
        if (auth.currentUser == null) {
            Toast.makeText(this, "Please sign in first", Toast.LENGTH_SHORT).show()
            return
        }

        showStatus("⏳ Syncing...")
        binding.btnSyncNow.isEnabled = false

        SyncWorker.runNow(this)

        // Re-enable button after a few seconds and check backend connection
        lifecycleScope.launch {
            kotlinx.coroutines.delay(3000)
            binding.btnSyncNow.isEnabled = true

            val reachable = BackendApiClient.isBackendReachable()
            if (reachable) {
                showStatus("✅ Sync queued! Backend is reachable at ${BuildConfig.BACKEND_BASE_URL}")
            } else {
                showStatus("⚠️ Backend not reachable at ${BuildConfig.BACKEND_BASE_URL}\n" +
                        "Make sure your backend is running and BACKEND_BASE_URL is correct in build.gradle.kts")
            }
        }
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    private fun showStatus(message: String) {
        val time = ZonedDateTime.now().format(DateTimeFormatter.ofPattern("HH:mm:ss"))
        binding.tvStatus.text = "[$time] $message"
        Log.d(TAG, "Status: $message")
    }

    private fun openHealthConnectSettings() {
        try {
            startActivity(Intent(Intent.ACTION_VIEW).apply {
                data = Uri.parse("market://details?id=com.google.android.apps.healthdata")
                setPackage("com.android.vending")
            })
        } catch (e: Exception) {
            startActivity(Intent(Intent.ACTION_VIEW).apply {
                data = Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata")
            })
        }
    }
}
