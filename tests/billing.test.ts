import { creditsForDuration, secondsRemaining, secondsRemainingLabel } from '@/lib/billing';

describe('billing', () => {
  describe('creditsForDuration', () => {
    it('returns 0 for duration within free grace period', () => {
      expect(creditsForDuration(0)).toBe(0);
      expect(creditsForDuration(30)).toBe(0);
      expect(creditsForDuration(60)).toBe(0);
    });

    it('charges 0.5 credits per 30-minute block', () => {
      expect(creditsForDuration(61)).toBe(0.5);
      expect(creditsForDuration(1800)).toBe(0.5); // exactly 30 min
      expect(creditsForDuration(1801)).toBe(1.0); // 30 min + 1 sec
      expect(creditsForDuration(3600)).toBe(1.0); // 1 hour
      expect(creditsForDuration(5400)).toBe(1.5); // 1.5 hours
    });

    it('rounds up to nearest 30-minute block', () => {
      expect(creditsForDuration(1860)).toBe(1.0); // 31 min -> 2 blocks
      expect(creditsForDuration(3599)).toBe(1.0); // 59:59 -> 2 blocks
    });
  });

  describe('secondsRemaining', () => {
    it('calculates remaining seconds from credits', () => {
      expect(secondsRemaining(0)).toBe(0);
      expect(secondsRemaining(0.5)).toBe(1800); // 30 min
      expect(secondsRemaining(1)).toBe(3600); // 1 hour
      expect(secondsRemaining(2)).toBe(7200); // 2 hours
    });
  });

  describe('secondsRemainingLabel', () => {
    it('formats remaining time as human-readable', () => {
      expect(secondsRemainingLabel(0)).toBe('0m');
      expect(secondsRemainingLabel(0.5)).toBe('30m');
      expect(secondsRemainingLabel(1)).toBe('1h');
      expect(secondsRemainingLabel(1.5)).toBe('1h 30m');
      expect(secondsRemainingLabel(2)).toBe('2h');
      expect(secondsRemainingLabel(2.5)).toBe('2h 30m');
    });
  });
});