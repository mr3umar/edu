# Add project specific ProGuard rules here.
# By default, the flags in this file are appended to flags specified
# in /usr/local/Cellar/android-sdk/24.3.3/tools/proguard/proguard-android.txt
# You can edit the include path and order by changing the proguardFiles
# directive in build.gradle.
#
# For more details, see
#   http://developer.android.com/guide/developing/tools/proguard.html

# react-native-reanimated
-keep class com.swmansion.reanimated.** { *; }
-keep class com.facebook.react.turbomodule.** { *; }

# expo-gl: its C++ calls GLContext.flush() by name (JNI); R8 renamed or dropped it and the 3D map crashed on its
# first frame in release builds. (Also in app.json, expo-build-properties' extraProguardRules, for prebuild.)
-keep class expo.modules.gl.** { *; }

# Add any project specific keep options here:
