# Deferred Android notification work for kp_toolverse_android

The installed app checks app updates and general announcements when opened, subject to a 12-hour interval. The v2.2.1 background worker handles festival greetings only. Web notice preferences and web metrics apply to the web interface.

For a future Android release, plan Firebase Cloud Messaging for background announcements, urgent notices and version-aware app updates. Include consent, device token rotation and opt-out, authenticated server delivery, deduplication with existing polling, expiry, quiet hours, native images, action buttons and delivery reporting. Test on physical devices with the app open, backgrounded, offline and force-stopped before promising delivery. No Firebase credentials belong in the repository.
