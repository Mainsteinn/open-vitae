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
        // Kept as plain literals so app stores (F-Droid) can read them.
        // versionCode = major * 10000 + minor * 100 + patch; CI checks that the two agree.
        versionCode = 10002
        versionName = "1.0.2"
        // Builds that are not releases get a suffix such as "-dev.42".
        System.getenv("OV_VERSION_SUFFIX")?.let { versionNameSuffix = it }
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
