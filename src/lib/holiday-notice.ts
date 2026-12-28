export const HOLIDAY_NOTICE_ENDS_AT = '2027-01-08T00:00:00+03:00';
export const HOLIDAY_NOTICE_MARKER = '<!-- scoutpc:holiday-notice -->';

const endsAt = Date.parse(HOLIDAY_NOTICE_ENDS_AT);

export function holidayNoticeHtml(now = Date.now()) {
  if (!Number.isFinite(endsAt) || now >= endsAt) return '';
  return '<p class="holiday-notice" role="note" data-temporary><strong>Праздничный график:</strong> мастерская закрыта 1–7 января 2027 года. Заявки принимаются дистанционно. Выполнение заказов возобновляется с 8 января 2027 года.</p>';
}

export function renderHolidayNotice(content: string) {
  return content.replaceAll(HOLIDAY_NOTICE_MARKER, holidayNoticeHtml());
}
