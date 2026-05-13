plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.google.services)
}

android {
    namespace = "com.smartwatchhealth.companion"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.smartwatchhealth.companion"
        minSdk = 28          // Health Connect requires API 28+; Pixel 9 XL ships with API 34
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"

        // ── Backend URL ───────────────────────────────────────────────────────
        // Change this to your deployed backend URL before publishing.
        // For local dev over USB/same WiFi, replace with your machine's LAN IP.
        // e.g. "http://192.168.1.42:4000"  or  "https://your-backend.railway.app"
        buildConfigField("String", "BACKEND_BASE_URL", "\"https://vitalwatch-production-3c4f.up.railway.app\"")
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            // Override for production deploy — set your real URL here
            buildConfigField("String", "BACKEND_BASE_URL", "\"https://YOUR_BACKEND_URL_HERE\"")
        }
    }

    buildFeatures {
        buildConfig = true
        viewBinding = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.appcompat)
    implementation(libs.material)
    implementation(libs.androidx.activity.ktx)
    implementation(libs.androidx.lifecycle.viewmodel)

    // Health Connect — reads Pixel 9 XL sensors + Samsung Galaxy Watch 6 (via Samsung Health)
    implementation(libs.health.connect.client)

    // Firebase — authentication (ID token sent with every API request)
    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.auth.ktx)

    // Google Sign-In (for Firebase auth)
    implementation(libs.google.signin)

    // WorkManager — background sync every 30 min
    implementation(libs.work.runtime.ktx)

    // Retrofit + Gson — HTTP calls to the Express backend
    implementation(libs.retrofit)
    implementation(libs.retrofit.gson)
    implementation(libs.okhttp.logging)
    implementation(libs.gson)

    // Coroutines
    implementation(libs.coroutines.android)
}
