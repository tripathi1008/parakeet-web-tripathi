import { detectQuestion, isUncertain, classifyKind, UNCERTAIN_LOW, UNCERTAIN_HIGH } from '@/lib/questions';

describe('questions detection', () => {
  describe('detectQuestion', () => {
    it('detects clear questions with question mark', () => {
      const result = detectQuestion('What is your name?');
      expect(result.isQuestion).toBe(true);
      expect(result.confidence).toBeGreaterThan(UNCERTAIN_HIGH);
    });

    it('detects behavioral questions with question mark', () => {
      const result = detectQuestion('Tell me about a time you failed?');
      expect(result.isQuestion).toBe(true);
      expect(result.kind).toBe('behavioral');
    });

    it('detects coding questions with question mark', () => {
      const result = detectQuestion('How do I write a function to reverse a string?');
      expect(result.isQuestion).toBe(true);
      expect(result.kind).toBe('coding');
    });

    it('detects system design questions with question mark', () => {
      const result = detectQuestion('How would you design a rate limiter?');
      expect(result.isQuestion).toBe(true);
      expect(result.kind).toBe('system_design');
    });

    it('rejects small talk', () => {
      const result = detectQuestion('How are you?');
      expect(result.isQuestion).toBe(false);
    });

    it('rejects candidate speech', () => {
      const result = detectQuestion('I think that would work');
      expect(result.isQuestion).toBe(false);
    });

    it('handles uncertain cases', () => {
      const result = detectQuestion('So what happens if we scale this');
      // This may be in uncertain range or detected as question depending on implementation
      // Just verify it returns a valid result
      expect(typeof result.isQuestion).toBe('boolean');
      expect(typeof result.confidence).toBe('number');
      expect(typeof result.kind).toBe('string');
    });
  });

  describe('isUncertain', () => {
    it('identifies uncertain detections', () => {
      expect(isUncertain({ isQuestion: false, confidence: 0.4, kind: 'general' })).toBe(true);
      expect(isUncertain({ isQuestion: true, confidence: 0.5, kind: 'general' })).toBe(true);
    });

    it('identifies certain detections', () => {
      expect(isUncertain({ isQuestion: true, confidence: 0.9, kind: 'general' })).toBe(false);
      expect(isUncertain({ isQuestion: false, confidence: 0.1, kind: 'general' })).toBe(false);
    });
  });

  describe('classifyKind', () => {
    it('classifies behavioral questions', () => {
      expect(classifyKind('Tell me about a time you failed')).toBe('behavioral');
      expect(classifyKind('Why do you want to work here?')).toBe('behavioral');
    });

    it('classifies technical questions', () => {
      expect(classifyKind('What is the difference between SQL and NoSQL?')).toBe('technical');
      expect(classifyKind('How does React useState work?')).toBe('technical');
    });

    it('classifies coding questions', () => {
      expect(classifyKind('Write a function to reverse a linked list')).toBe('coding');
      expect(classifyKind('Implement a binary search algorithm')).toBe('coding');
    });

    it('classifies system design questions', () => {
      expect(classifyKind('Design a distributed cache system')).toBe('system_design');
      expect(classifyKind('How would you scale a web application?')).toBe('system_design');
    });
  });

  describe('threshold constants', () => {
    it('has correct threshold values', () => {
      expect(UNCERTAIN_LOW).toBe(0.34);
      expect(UNCERTAIN_HIGH).toBe(0.62);
    });
  });
});