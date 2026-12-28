import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { setTraditionalChineseMessages } from '@travellist/shared';
import { afterEach, vi } from 'vitest';

setTraditionalChineseMessages();

// jsdom 沒有實作捲動
window.scrollTo = vi.fn();

afterEach(cleanup);
