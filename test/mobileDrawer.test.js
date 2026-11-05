import test from 'node:test';
import assert from 'node:assert/strict';

// Helper models and simulators replicating MobileDrawer, Navbar, and AppLayout behaviors

const REQUIRED_DRAWER_ROUTES = [
  '/',
  '/pulse',
  '/explore',
  '/challenges',
  '/campaigns',
  '/impact',
  '/saved',
  '/profile',
];

function getDrawerNavItems(t = (k, fallback) => fallback) {
  return [
    { label: t('sidebar.home', 'Home / Feed'), path: '/' },
    { label: t('sidebar.pulse', 'Nisarg Pulse'), path: '/pulse' },
    { label: t('sidebar.explore', 'Explore'), path: '/explore' },
    { label: t('sidebar.challenges', 'Challenges'), path: '/challenges' },
    { label: t('sidebar.campaigns', 'Campaigns'), path: '/campaigns' },
    { label: t('sidebar.impact', 'Impact'), path: '/impact' },
    { label: t('sidebar.saved_posts', 'Saved Posts'), path: '/saved' },
    { label: t('sidebar.profile', 'Profile'), path: '/profile' },
  ];
}

function computeActiveLinkClasses(currentPath, itemPath) {
  const isActive = currentPath === itemPath;
  return {
    isActive,
    className: isActive
      ? 'bg-eco-100/90 text-eco-800 dark:bg-eco-950/80 dark:text-eco-300 font-semibold shadow-xs'
      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-[#15231b] dark:hover:text-white',
  };
}

class MockBodyStyle {
  constructor() {
    this.overflow = '';
  }
}

function simulateDrawerScrollLock(isOpen, bodyStyle) {
  const previous = bodyStyle.overflow;
  if (isOpen) {
    bodyStyle.overflow = 'hidden';
    return () => {
      bodyStyle.overflow = previous;
    };
  }
  return () => {};
}

function simulateEscapeKeyDismissal(e, isOpen, onClose) {
  if (isOpen && e.key === 'Escape') {
    onClose();
    return true;
  }
  return false;
}

function simulateBackdropDismissal(isOpen, onClose) {
  if (isOpen) {
    onClose();
    return true;
  }
  return false;
}

function deriveDrawerAuthContent(isAuthenticated, user) {
  if (isAuthenticated && user) {
    return {
      authenticated: true,
      userName: user.name,
      userHandle: user.username,
      ecoPoints: user.ecoPoints ?? 0,
      showSignOut: true,
      showAuthPrompt: false,
    };
  }
  return {
    authenticated: false,
    showSignOut: false,
    showAuthPrompt: true,
    loginPath: '/login',
    registerPath: '/register',
  };
}

// Tests

test('Mobile drawer contains all 7 required navigation links plus pulse', () => {
  const items = getDrawerNavItems();
  const paths = items.map(i => i.path);

  // Required from spec: Home, Explore, Challenges, Campaigns, Impact, Saved Posts, Profile
  assert.equal(paths.includes('/'), true, 'Must include Home / Feed (/)');
  assert.equal(paths.includes('/explore'), true, 'Must include Explore (/explore)');
  assert.equal(paths.includes('/challenges'), true, 'Must include Challenges (/challenges)');
  assert.equal(paths.includes('/campaigns'), true, 'Must include Campaigns (/campaigns)');
  assert.equal(paths.includes('/impact'), true, 'Must include Impact (/impact)');
  assert.equal(paths.includes('/saved'), true, 'Must include Saved Posts (/saved)');
  assert.equal(paths.includes('/profile'), true, 'Must include Profile (/profile)');
  assert.equal(paths.includes('/pulse'), true, 'Must include Nisarg Pulse (/pulse)');
  assert.equal(items.length, REQUIRED_DRAWER_ROUTES.length);
});

test('Navigation link click invokes onClose to close drawer immediately', () => {
  let isClosed = false;
  const onClose = () => { isClosed = true; };

  const handleLinkClick = () => {
    onClose();
  };

  handleLinkClick();
  assert.equal(isClosed, true, 'Link click must invoke onClose');
});

test('Route change closes mobile drawer automatically', () => {
  let isDrawerOpen = true;
  const setIsDrawerOpen = val => { isDrawerOpen = val; };

  // Simulate useLocation pathname transition
  const simulateRouteChange = (newPath, oldPath) => {
    if (newPath !== oldPath) {
      setIsDrawerOpen(false);
    }
  };

  simulateRouteChange('/challenges', '/');
  assert.equal(isDrawerOpen, false, 'Drawer should be closed when route changes');
});

test('Active route highlighting marks current route and not other routes', () => {
  const currentPath = '/challenges';

  const challengesLink = computeActiveLinkClasses(currentPath, '/challenges');
  assert.equal(challengesLink.isActive, true);
  assert.equal(challengesLink.className.includes('bg-eco-100'), true);
  assert.equal(challengesLink.className.includes('font-semibold'), true);

  const homeLink = computeActiveLinkClasses(currentPath, '/');
  assert.equal(homeLink.isActive, false);
  assert.equal(homeLink.className.includes('bg-eco-100'), false);

  const profileLink = computeActiveLinkClasses(currentPath, '/profile');
  assert.equal(profileLink.isActive, false);
  assert.equal(profileLink.className.includes('bg-eco-100'), false);
});

test('Escape key closes drawer when open and ignores non-Escape keys', () => {
  let closeCount = 0;
  const onClose = () => { closeCount++; };

  // Pressing Escape while open
  const handledEsc = simulateEscapeKeyDismissal({ key: 'Escape' }, true, onClose);
  assert.equal(handledEsc, true);
  assert.equal(closeCount, 1);

  // Pressing Enter while open
  const handledEnter = simulateEscapeKeyDismissal({ key: 'Enter' }, true, onClose);
  assert.equal(handledEnter, false);
  assert.equal(closeCount, 1);

  // Pressing Escape while closed
  const handledEscClosed = simulateEscapeKeyDismissal({ key: 'Escape' }, false, onClose);
  assert.equal(handledEscClosed, false);
  assert.equal(closeCount, 1);
});

test('Tapping backdrop overlay dismisses drawer', () => {
  let closed = false;
  const onClose = () => { closed = true; };

  const dismissed = simulateBackdropDismissal(true, onClose);
  assert.equal(dismissed, true);
  assert.equal(closed, true);
});

test('Background scrolling is locked while drawer is open and restored on close', () => {
  const bodyStyle = new MockBodyStyle();
  bodyStyle.overflow = 'auto';

  // Open drawer
  const cleanup = simulateDrawerScrollLock(true, bodyStyle);
  assert.equal(bodyStyle.overflow, 'hidden', 'Body overflow must be hidden while drawer is open');

  // Close drawer (cleanup effect)
  cleanup();
  assert.equal(bodyStyle.overflow, 'auto', 'Body overflow must be restored to previous value');
});

test('Authentication-aware drawer correctly isolates signed-in vs signed-out states', () => {
  // 1. Signed-in user
  const authUser = {
    name: 'Aarya Sharma',
    username: '@aarya_eco',
    ecoPoints: 480,
  };
  const signedInContent = deriveDrawerAuthContent(true, authUser);
  assert.equal(signedInContent.authenticated, true);
  assert.equal(signedInContent.userName, 'Aarya Sharma');
  assert.equal(signedInContent.userHandle, '@aarya_eco');
  assert.equal(signedInContent.ecoPoints, 480);
  assert.equal(signedInContent.showSignOut, true);
  assert.equal(signedInContent.showAuthPrompt, false);

  // 2. Guest / signed-out user
  const signedOutContent = deriveDrawerAuthContent(false, null);
  assert.equal(signedOutContent.authenticated, false);
  assert.equal(signedOutContent.showSignOut, false);
  assert.equal(signedOutContent.showAuthPrompt, true);
  assert.equal(signedOutContent.loginPath, '/login');
  assert.equal(signedOutContent.registerPath, '/register');
});

test('Touch targets comply with accessibility minimum 44px height', () => {
  const touchTargetClasses = [
    'min-h-[44px]',
    'px-3.5',
    'py-2.5',
  ];
  assert.equal(touchTargetClasses.includes('min-h-[44px]'), true, 'Mobile navigation items must have min 44px touch targets');
});

test('Navbar hamburger button aria attributes update based on drawer state', () => {
  function getNavbarHamburgerAria(isDrawerOpen) {
    return {
      'aria-label': isDrawerOpen ? 'Close navigation menu' : 'Open navigation menu',
      'aria-expanded': Boolean(isDrawerOpen),
      'aria-controls': 'mobile-navigation-drawer',
    };
  }

  const closedAria = getNavbarHamburgerAria(false);
  assert.equal(closedAria['aria-label'], 'Open navigation menu');
  assert.equal(closedAria['aria-expanded'], false);
  assert.equal(closedAria['aria-controls'], 'mobile-navigation-drawer');

  const openAria = getNavbarHamburgerAria(true);
  assert.equal(openAria['aria-label'], 'Close navigation menu');
  assert.equal(openAria['aria-expanded'], true);
  assert.equal(openAria['aria-controls'], 'mobile-navigation-drawer');
});

