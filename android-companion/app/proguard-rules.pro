# Keep Health Connect classes
-keep class androidx.health.connect.** { *; }

# Keep Retrofit + Gson model classes
-keep class com.smartwatchhealth.companion.model.** { *; }
-keepattributes Signature
-keepattributes *Annotation*

# Retrofit
-dontwarn retrofit2.**
-keep class retrofit2.** { *; }

# OkHttp
-dontwarn okhttp3.**
-dontwarn okio.**

# Firebase
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.** { *; }
