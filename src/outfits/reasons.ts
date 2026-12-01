import type { I18nService } from '@nestjs/i18n';
import { colorKey } from '../colors/color-utils.js';
import type { Reason } from './outfit-engine.js';

/** Turns an engine reason into a sentence in the current request's language. */
export function renderReason(reason: Reason, i18n: I18nService): string {
  const a = reason.args ?? {};
  const args: Record<string, unknown> = { ...a };
  if (a.style) args.style = i18n.translate(`styles.${a.style}`);
  if (a.color) args.color = i18n.translate(`colors.${colorKey(a.color)}`);
  if (a.layers) {
    args.layers = a.layers
      .map((code) => i18n.translate(`categories.${code}`).toLowerCase())
      .join(' + ');
  }
  return i18n.translate(`reasons.${reason.key}`, { args });
}
