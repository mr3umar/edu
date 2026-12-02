Pod::Spec.new do |s|
  s.name           = 'NativeDirection'
  s.version        = '0.0.1'
  s.summary        = 'The app language\'s direction for native views (navigation pushes, pops, back swipe).'
  s.author         = ''
  s.homepage       = 'https://example.invalid'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.dependency 'React-Core'
  s.source_files = '**/*.{h,m,swift}'
end
