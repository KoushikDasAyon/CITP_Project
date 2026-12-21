// Business logic layer: helper functions (no browser, no network).
import { describe, expect, it } from 'vitest';
import {
  cleanCharacters, formatLifeSpan, formatRating, formatRole, formatRuntime, formatVotes, formatYears,
  idFromUrl, searchKindText,
} from '../src/logic/format';
import { validateEmail, validateRegistration } from '../src/logic/validators';

describe('format helpers', () => {
  it('years', () => {
    expect(formatYears(1994, null)).toBe('1994');
    expect(formatYears(2001, 2005)).toBe('2001-2005');
    expect(formatYears(null, null)).toBe('');
  });
  it('runtime', () => {
    expect(formatRuntime(45)).toBe('45 min');
    expect(formatRuntime(142)).toBe('2 h 22 min');
    expect(formatRuntime(120)).toBe('2 h');
    expect(formatRuntime(null)).toBe('');
  });
  it('rating and votes', () => {
    expect(formatRating(8.8123)).toBe('8.8');
    expect(formatRating(null)).toBe('');
    expect(formatVotes(1234567)).toBe('1,234,567 votes');
    expect(formatVotes(1)).toBe('1 vote');
    expect(formatVotes(0)).toBe('no votes yet');
  });
  it('life span', () => {
    expect(formatLifeSpan(1950, null)).toBe('1950 -');
    expect(formatLifeSpan(1930, 2001)).toBe('1930 - 2001');
    expect(formatLifeSpan(null, null)).toBe('');
  });
  it('characters and roles from IMDb text', () => {
    expect(cleanCharacters('["Bruce Wayne","Batman"]')).toBe('Bruce Wayne, Batman');
    expect(cleanCharacters(null)).toBe('');
    expect(formatRole('actor', '["Hero"]')).toBe('actor as Hero');
    expect(formatRole('director', null)).toBe('director');
  });
  it('id from url and search kind', () => {
    expect(idFromUrl('http://localhost:3000/api/users/me/search-history/17')).toBe(17);
    expect(searchKindText('string_search')).toBe('Text search');
    expect(searchKindText('something_new')).toBe('something_new');
  });
});

describe('validators', () => {
  it('accepts a correct registration', () => {
    expect(validateRegistration({ username: 'alice', email: 'a@b.dk', password: 'password1' })).toEqual([]);
  });
  it('reports every problem', () => {
    expect(validateRegistration({ username: 'a', email: 'nope', password: '123' })).toHaveLength(3);
  });
  it('checks e-mail', () => {
    expect(validateEmail('x@y.org')).toEqual([]);
    expect(validateEmail('x@y')).toHaveLength(1);
  });
});
