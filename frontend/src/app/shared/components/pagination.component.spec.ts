import { pageRange } from './pagination.component';

describe('pageRange', () => {
  it('describes the first page', () => {
    expect(pageRange(1, 10, 42)).toEqual({ from: 1, to: 10, totalPages: 5 });
  });

  it('clamps the last page to the total', () => {
    expect(pageRange(5, 10, 42)).toEqual({ from: 41, to: 42, totalPages: 5 });
  });

  it('handles an empty list', () => {
    expect(pageRange(1, 10, 0)).toEqual({ from: 0, to: 0, totalPages: 1 });
  });
});
