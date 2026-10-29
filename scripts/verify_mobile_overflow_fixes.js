const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const jwt = require('jsonwebtoken');

const ARTIFACT_DIR = path.resolve('C:/Users/acer/.gemini/antigravity/brain/eae27c96-8901-4300-97b9-b4d8baa4e23d');
const JWT_SECRET = 'nithya_yoga_secure_jwt_secret_key_2026_mindful_wellness_prod';

async function runVerification() {
  console.log('=== RUNNING FINAL PLAYWRIGHT SCREENSHOT VERIFICATION ===');
  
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

  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      permissions: ['camera', 'microphone'],
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_5 like Mac OS X) AppleWebKit/605.1.15'
    });

    const page = await context.newPage();

    // 1. Trainer Portal
    await page.addInitScript((token) => {
      localStorage.setItem('nithya_admin_token', token);
      localStorage.setItem('nithya_active_tab', 'admin');
      localStorage.setItem('nithya_theme', 'light');
      localStorage.setItem('nithya_lang', 'en');
    }, validAdminToken);

    await page.goto('http://localhost:8080/?tab=admin', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);

    const adminScreenshotPath = path.join(ARTIFACT_DIR, 'trainer_portal_authenticated_mobile.png');
    await page.screenshot({ path: adminScreenshotPath, fullPage: false });
    console.log(`  ✓ Trainer Portal saved: ${adminScreenshotPath}`);

    // Scroll to tabs
    await page.evaluate(() => {
      const tabs = document.querySelector('.trainer-tabs-dock');
      if (tabs) tabs.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await page.waitForTimeout(800);
    const tabsScreenshotPath = path.join(ARTIFACT_DIR, 'trainer_tabs_mobile_clean.png');
    await page.screenshot({ path: tabsScreenshotPath, fullPage: false });
    console.log(`  ✓ Trainer Tabs saved: ${tabsScreenshotPath}`);

    // 2. Live Classroom
    await page.addInitScript(() => {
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

    await page.goto('http://localhost:8080/#/student/live/cls-1', { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(2500);

    // Scroll video stage into center view so dock is fully visible
    await page.evaluate(() => {
      const stage = document.querySelector('.figma-featured-video-card');
      if (stage) stage.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await page.waitForTimeout(800);

    const liveScreenshotPath = path.join(ARTIFACT_DIR, 'live_classroom_mobile_clean.png');
    await page.screenshot({ path: liveScreenshotPath, fullPage: false });
    console.log(`  ✓ Live Classroom stage saved: ${liveScreenshotPath}`);

    await context.close();
  } finally {
    await browser.close();
  }
}

runVerification();
