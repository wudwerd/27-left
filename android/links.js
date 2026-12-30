// Promote the invitation on Android without redirecting or recording device details.
if (/Android/i.test(navigator.userAgent)) document.documentElement.classList.add('on-android');
else if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) document.documentElement.classList.add('on-ios');
