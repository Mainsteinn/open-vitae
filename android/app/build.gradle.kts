plugins {
    id("com.android.application")
}

// Release signing comes from CI secrets; without them (forks, local builds) the debug key is used.
val ksPath: String? = System.getenv("OV_KEYSTORE")

android {
    namespace = "dev.mainstein.openvitae"
    compileSdk {
        version = release(37) { minorApiLevel = 1 }
    }

    defaultConfig {
        applicationId = "dev.mainstein.openvitae"
        minSdk = 26
        targetSdk = 36
        versionCode = (System.getenv("OV_VERSION_CODE") ?: "1").toInt()
        versionName = (System.getenv("OV_VERSION_NAME") ?: "1.0.0").removePrefix("v")
    }

    signingConfigs {
        if (ksPath != null) {
            create("release") {
                storeFile = file(ksPath)
                storePassword = System.getenv("OV_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("OV_KEY_ALIAS")
                keyPassword = System.getenv("OV_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isDebuggable = false
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName(if (ksPath != null) "release" else "debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    buildFeatures { buildConfig = true }
    // Fonts and scripts are stored as they are; compressing them again gains little.
    androidResources { noCompress += listOf("ttf", "woff2") }
    // Do not embed the dependency list (a signed blob anyone can read) in the APK.
    dependenciesInfo { includeInApk = false; includeInBundle = false }
}

// The app is the website itself: refuse to build without it.
tasks.named("preBuild") {
    doFirst {
        if (!file("src/main/assets/www/index.html").isFile) {
            throw GradleException("Build the website first: npm run build, then copy dist/ to android/app/src/main/assets/www/ (npm run android:assets does both)")
        }
    }
}
