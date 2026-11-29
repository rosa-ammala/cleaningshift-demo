// Draft messages to the customer. Shown in the UI only; nothing is actually sent.
import { formatFinnishDate } from '../domain/dates.js';
import type { IsoDate, TimeOfDay } from '../domain/types.js';

const SIGNATURE = 'Ystävällisin terveisin\nDemosiivous, asiakaspalvelu';

const firstName = (fullName: string) => fullName.split(' ')[0];

interface NoticeBase {
  customerName: string;
  cleanerName: string;
  startTime: TimeOfDay;
  endTime: TimeOfDay;
}

export function substituteNotice(p: NoticeBase & { date: IsoDate }): string {
  return [
    `Hei ${firstName(p.customerName)},`,
    '',
    `siivoojasi on estynyt, joten käynnilläsi ${formatFinnishDate(p.date)} klo ${p.startTime}–${p.endTime} ` +
      `siivoojana toimii ${firstName(p.cleanerName)}. Muuten käynti toteutuu normaalisti.`,
    '',
    SIGNATURE,
  ].join('\n');
}

export function rescheduleNotice(p: NoticeBase & { originalDate: IsoDate; newDate: IsoDate }): string {
  return [
    `Hei ${firstName(p.customerName)},`,
    '',
    `valitettavasti siivoojasi on estynyt, emmekä löytäneet sijaista käynnillesi ` +
      `${formatFinnishDate(p.originalDate)} klo ${p.startTime}–${p.endTime}. ` +
      `Siirsimme käynnin päivälle ${formatFinnishDate(p.newDate)} samaan aikaan, ` +
      `ja siivoojana toimii ${firstName(p.cleanerName)}.`,
    '',
    'Jos uusi aika ei sovi, vastaathan tähän viestiin, niin etsimme toisen ajan.',
    '',
    SIGNATURE,
  ].join('\n');
}