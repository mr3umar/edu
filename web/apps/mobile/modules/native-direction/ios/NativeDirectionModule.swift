import ExpoModulesCore
import React
import UIKit

// The app's own language direction for UIKit (the user, 2026-11-29: with the phone in English and the app in Arabic,
// screens slid in left to right). React Native's forceRTL lays out its own views, but UIKit's navigation (push, pop,
// the back swipe, the back chevron) follows the system's language unless told otherwise. Set for every view created
// after it: at launch (from React Native's saved RTL flag, before the first screen) and from JS right before the
// language-change reload, which rebuilds every screen.
enum NativeDirection {
  static func apply(rtl: Bool) {
    let attribute: UISemanticContentAttribute = rtl ? .forceRightToLeft : .forceLeftToRight
    UIView.appearance().semanticContentAttribute = attribute
    UINavigationBar.appearance().semanticContentAttribute = attribute
    for scene in UIApplication.shared.connectedScenes {
      guard let windows = (scene as? UIWindowScene)?.windows else { continue }
      for window in windows { window.semanticContentAttribute = attribute }
    }
  }
}

public class NativeDirectionModule: Module {
  public func definition() -> ModuleDefinition {
    Name("NativeDirection")
    AsyncFunction("setDirection") { (rtl: Bool) in
      NativeDirection.apply(rtl: rtl)
    }.runOnQueue(.main)
  }
}

public class NativeDirectionAppDelegate: ExpoAppDelegateSubscriber {
  public func application(_ application: UIApplication, didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil) -> Bool {
    NativeDirection.apply(rtl: RCTI18nUtil.sharedInstance().isRTL())
    return true
  }
}
