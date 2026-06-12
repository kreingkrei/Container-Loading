import { driver } from 'driver.js';
import { TOUR_STEPS } from './tour.steps.js';
import { tourStorage } from './tour.storage.js';

const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 300;

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function waitForElement(selector, retries = MAX_RETRIES) {
  for (let i = 0; i < retries; i++) {
    const el = document.querySelector(selector);
    if (el) return el;
    await sleep(RETRY_DELAY_MS);
  }
  return null;
}

export function createTourService({ navigate, onComplete, onSkip } = {}) {
  let driverInstance = null;

  async function prepareStep(step) {
    if (step.route && navigate) {
      navigate(step.route);
      await sleep(400);
    }
    if (step.element) {
      await waitForElement(step.element);
    }
  }

  async function start(tourType) {
    const rawSteps = TOUR_STEPS[tourType];
    if (!rawSteps?.length) return;

    // Pre-navigate to first route-bearing step
    const firstRouted = rawSteps.find(s => s.route);
    if (firstRouted?.route && navigate) {
      navigate(firstRouted.route);
      await sleep(400);
    }

    const steps = rawSteps.map(step => ({
      element: step.element,
      popover: {
        title: step.popover.title,
        description: step.popover.description,
        side: step.popover.side || 'bottom',
        align: 'start',
      },
    }));

    driverInstance = driver({
      popoverClass: 'cargo-tour-popover',
      showProgress: true,
      allowClose: true,
      nextBtnText: 'ถัดไป →',
      prevBtnText: '← ย้อนกลับ',
      doneBtnText: '✓ เสร็จสิ้น',
      onDestroyed() {
        const isComplete = driverInstance?.getActiveIndex() === undefined;
        if (isComplete) {
          tourStorage.markSeen();
          onComplete?.();
        } else {
          tourStorage.markSkipped();
          onSkip?.();
        }
        driverInstance = null;
      },
      steps,
    });

    // For steps that need navigation, use onNextClick hook
    const origMove = driverInstance.moveNext?.bind(driverInstance);
    driverInstance.drive();
  }

  function destroy() {
    driverInstance?.destroy();
    driverInstance = null;
  }

  return { start, destroy };
}
