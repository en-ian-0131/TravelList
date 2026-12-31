import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { setTraditionalChineseMessages } from '@travellist/shared';
import { afterEach, vi } from 'vitest';

setTraditionalChineseMessages();

// 預設只等 1 秒，機器忙碌時第一次渲染可能來不及
configure({ asyncUtilTimeout: 5000 });

// jsdom 沒有實作捲動
window.scrollTo = vi.fn();

afterEach(cleanup);
