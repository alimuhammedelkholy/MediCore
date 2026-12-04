import { initialsOf } from './avatar.component';

describe('initialsOf', () => {
  it('uses the first and last name', () => {
    expect(initialsOf('Mona Hassan Ali')).toBe('MA');
  });

  it('copes with a single name', () => {
    expect(initialsOf('Nour')).toBe('N');
  });

  it('copes with an empty name', () => {
    expect(initialsOf('   ')).toBe('?');
  });
});
