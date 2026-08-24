import { formatDuration, formatOffset, formatDate, formatRelative, formatBytes, formatCredits, initialsOf } from '@/lib/utils';

describe('utils', () => {
  describe('formatDuration', () => {
    it('formats seconds correctly', () => {
      expect(formatDuration(0)).toBe('0s');
      expect(formatDuration(30)).toBe('30s');
      expect(formatDuration(59)).toBe('59s');
      expect(formatDuration(60)).toBe('1m 00s');
      expect(formatDuration(90)).toBe('1m 30s');
      expect(formatDuration(3600)).toBe('1h 00m');
      expect(formatDuration(3661)).toBe('1h 01m');
      expect(formatDuration(7200)).toBe('2h 00m');
    });

    it('handles negative values', () => {
      expect(formatDuration(-10)).toBe('0s');
    });
  });

  describe('formatOffset', () => {
    it('formats milliseconds to MM:SS', () => {
      expect(formatOffset(0)).toBe('00:00');
      expect(formatOffset(1000)).toBe('00:01');
      expect(formatOffset(60000)).toBe('01:00');
      expect(formatOffset(61000)).toBe('01:01');
      expect(formatOffset(3600000)).toBe('60:00');
    });
  });

  describe('formatDate', () => {
    it('formats date correctly', () => {
      const date = new Date('2024-01-15T10:30:00Z');
      expect(formatDate(date)).toBe('Jan 15, 2024');
    });

    it('handles string input', () => {
      expect(formatDate('2024-01-15')).toBe('Jan 15, 2024');
    });
  });

  describe('formatRelative', () => {
    it('formats relative time', () => {
      const now = new Date();
      expect(formatRelative(now)).toBe('just now');
      expect(formatRelative(new Date(Date.now() - 30000))).toBe('just now');
      expect(formatRelative(new Date(Date.now() - 60000))).toBe('1m ago');
      expect(formatRelative(new Date(Date.now() - 3600000))).toBe('1h ago');
      expect(formatRelative(new Date(Date.now() - 86400000))).toBe('1d ago');
    });
  });

  describe('formatBytes', () => {
    it('formats bytes correctly', () => {
      expect(formatBytes(0)).toBe('0 B');
      expect(formatBytes(500)).toBe('500 B');
      expect(formatBytes(1024)).toBe('1 KB');
      expect(formatBytes(1536)).toBe('2 KB'); // toFixed(0) rounds 1.5 to 2
      expect(formatBytes(1048576)).toBe('1.0 MB'); // toFixed(1) gives 1.0
      expect(formatBytes(1572864)).toBe('1.5 MB');
    });
  });

  describe('formatCredits', () => {
    it('formats credits without decimal for integers', () => {
      expect(formatCredits(1)).toBe('1');
      expect(formatCredits(10)).toBe('10');
      expect(formatCredits(0)).toBe('0');
    });

    it('formats credits with one decimal for non-integers', () => {
      expect(formatCredits(1.5)).toBe('1.5');
      expect(formatCredits(0.5)).toBe('0.5');
      expect(formatCredits(2.25)).toBe('2.3'); // toFixed(1) rounds
    });
  });

  describe('initialsOf', () => {
    it('extracts initials from name', () => {
      expect(initialsOf('John Doe')).toBe('JD');
      expect(initialsOf('Alice')).toBe('AL');
      expect(initialsOf('Bob Smith Jones')).toBe('BS');
    });

    it('handles email', () => {
      expect(initialsOf('john.doe@example.com')).toBe('JD');
    });

    it('handles empty string', () => {
      expect(initialsOf('')).toBe('?');
      expect(initialsOf('   ')).toBe('?');
    });
  });
});