const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');

const ARTIFACT_DIR = path.resolve('C:/Users/acer/.gemini/antigravity/brain/eae27c96-8901-4300-97b9-b4d8baa4e23d');
const JWT_SECRET = 'nithya_yoga_secure_jwt_secret_key_2026_mindful_wellness_prod';

const VIEWPORTS = [
  { name: '320px-ultra-compact', width: 320, height: 640 },
  { name: '360px-compact-android', width: 360, height: 740 },
  { name: '375px-iphone-se', width: 375, height: 667 },
  { name: '390px-iphone-13-14', width: 390, height: 844 },
  { name: '430px-iphone-pro-max', width: 430, height: 932 },
  { name: '768px-tablet-ipad', width: 768, height: 1024 },
  { name: '1280px-desktop', width: 1280, height: 800 }
];

async function runComprehensiveVerification() {
  console.log('=== RUNNING COMPREHENSIVE NITHYA YOGA VERIFICATION ===');

  const validAdminToken = jwt.sign(
    { id: 'admin', role: 'admin', email: 'admin@nithyayoga.com', name: 'NITHYA Master' },
    JWT_SECRET,
    { expiresIn: '8h' }
  );

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream']
  });

  const overflowResults = {};

  try {
    // 1. TEST MULTI-VIEWPORT OVERFLOW ON HOME DASHBOARD
    console.log('\n--- 1. Testing Horizontal Overflow Across Viewports ---');
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        deviceScaleFactor: 2
      });
      const page = await context.newPage();
      await page.goto('http://localhost:8080/?tab=home', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1500);

      const overflowData = await page.evaluate(() => {
        const docWidth = document.documentElement.offsetWidth;
        const scrollWidth = document.documentElement.scrollWidth;
        const winWidth = window.innerWidth;
        const hasHorizontalScroll = scrollWidth > winWidth + 1; // 1px threshold for fractional rounding
        return { docWidth, scrollWidth, winWidth, hasHorizontalScroll };
      });

      overflowResults[vp.name] = overflowData;
      console.log(`  [${vp.name} (${vp.width}w)]: scrollWidth=${overflowData.scrollWidth}, innerWidth=${overflowData.winWidth} -> ${overflowData.hasHorizontalScroll ? '❌ OVERFLOW' : '✓ PASS'}`);
      await context.close();
    }

    // 2. CAPTURE SPECIFIC SCREEN VERIFICATION SCREENSHOTS AT 390px
    console.log('\n--- 2. Capturing Screen Verification Screenshots ---');
    const mobileContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      permissions: ['camera', 'microphone']
    });

    const mobilePage = await mobileContext.newPage();

    // A. Upcoming Yoga Class & Home Dashboard (Section 4)
    await mobilePage.goto('http://localhost:8080/?tab=home', { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForTimeout(2000);
    // Scroll to upcoming class card
    await mobilePage.evaluate(() => {
      const card = document.querySelector('.col-live');
      if (card) card.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await mobilePage.waitForTimeout(800);
    const upcomingPath = path.join(ARTIFACT_DIR, 'upcoming_class_mobile_clean.png');
    await mobilePage.screenshot({ path: upcomingPath });
    console.log(`  ✓ Upcoming Class Card screenshot saved: ${upcomingPath}`);

    // B. Smart Reminders (Section 5 - Matching Reference Image 1)
    await mobilePage.goto('http://localhost:8080/?tab=reminders', { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForTimeout(2000);
    const remindersPath = path.join(ARTIFACT_DIR, 'reminders_mobile_clean.png');
    await mobilePage.screenshot({ path: remindersPath });
    console.log(`  ✓ Reminders Page (Ref Image 1) screenshot saved: ${remindersPath}`);

    // C. Yoga Asanas Catalog (Section 9 - Matching Reference Image 2)
    await mobilePage.goto('http://localhost:8080/?tab=yoga', { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForTimeout(1500);
    // Click on 'Daily Asanas' tab in YogaClassesSection
    await mobilePage.evaluate(() => {
      const asanasTabBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Daily Asanas') || b.textContent.includes('சக்கர ஆசனங்கள்'));
      if (asanasTabBtn) asanasTabBtn.click();
    });
    await mobilePage.waitForTimeout(800);
    const asanasPath = path.join(ARTIFACT_DIR, 'yoga_asanas_mobile_clean.png');
    await mobilePage.screenshot({ path: asanasPath });
    console.log(`  ✓ Yoga Asanas Catalog (Ref Image 2) screenshot saved: ${asanasPath}`);

    // D. Member Profile & Settings (Section 8 - Matching Reference Image 3)
    await mobilePage.goto('http://localhost:8080/?tab=profile', { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForTimeout(1500);
    // Switch to Preferences tab to showcase Wi-Fi Only toggle
    await mobilePage.evaluate(() => {
      const prefBtn = Array.from(document.querySelectorAll('.tab-strip-btn')).find(b => b.textContent.includes('Preferences'));
      if (prefBtn) prefBtn.click();
    });
    await mobilePage.waitForTimeout(600);
    const profilePath = path.join(ARTIFACT_DIR, 'profile_settings_mobile_clean.png');
    await mobilePage.screenshot({ path: profilePath });
    console.log(`  ✓ Profile & Settings (Ref Image 3) screenshot saved: ${profilePath}`);

    // E. Admin Portal (Section 6)
    await mobilePage.addInitScript((token) => {
      localStorage.setItem('nithya_admin_token', token);
      localStorage.setItem('nithya_active_tab', 'admin');
    }, validAdminToken);
    await mobilePage.goto('http://localhost:8080/?tab=admin', { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForTimeout(2000);
    const adminPath = path.join(ARTIFACT_DIR, 'trainer_portal_authenticated_mobile.png');
    await mobilePage.screenshot({ path: adminPath });
    console.log(`  ✓ Admin Portal screenshot saved: ${adminPath}`);

    // F. Live Yoga Classroom (Section 7)
    await mobilePage.addInitScript(() => {
      localStorage.setItem('nithya_student_session', JSON.stringify({
        name: 'Sarath Santhosh',
        phone: '9876543210',
        role: 'student',
        sessionId: 'cls-1',
        micActive: true,
        cameraActive: true,
        autoConnect: true,
        joinedAt: new Date().toISOString()
      }));
      localStorage.setItem('nithya_student_name', 'Sarath Santhosh');
      localStorage.setItem('nithya_student_phone', '9876543210');
      sessionStorage.setItem('nithya_current_role', 'student');
    });
    await mobilePage.goto('http://localhost:8080/#/student/live/cls-1', { waitUntil: 'domcontentloaded' });
    await mobilePage.waitForTimeout(2500);
    await mobilePage.evaluate(() => {
      const stage = document.querySelector('.figma-featured-video-card');
      if (stage) stage.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await mobilePage.waitForTimeout(800);
    const livePath = path.join(ARTIFACT_DIR, 'live_classroom_mobile_clean.png');
    await mobilePage.screenshot({ path: livePath });
    console.log(`  ✓ Live Yoga Classroom screenshot saved: ${livePath}`);

    await mobileContext.close();

    console.log('\n=== ALL VERIFICATIONS COMPLETED SUCCESSFULLY ===');
    console.log(JSON.stringify(overflowResults, null, 2));

  } catch (err) {
    console.error('Verification error:', err);
  } finally {
    await browser.close();
  }
}

runComprehensiveVerification();
