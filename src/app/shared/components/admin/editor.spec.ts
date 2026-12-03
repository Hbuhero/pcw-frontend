import {editor} from './editor';

describe('editor', () => {
  it('starts from a fresh form each time and closes after a successful save', async () => {
    const ed = editor(() => ({name: ''}));
    ed.start('u1', {name: 'Main'});
    ed.form.name = 'Changed'; ed.close();
    ed.start();
    expect(ed.form.name).toBe(''); expect(ed.uid()).toBeNull();

    ed.form.name = 'New';
    const saved: string[] = [];
    expect(await ed.submit(true, async form => saved.push(form.name))).toBeTrue();
    expect(saved).toEqual(['New']); expect(ed.open()).toBeFalse();
  });

  it('keeps the dialog open with the backend message when saving fails, and does not save an invalid form', async () => {
    const ed = editor(() => ({name: ''}));
    ed.start();
    let calls = 0;
    expect(await ed.submit(false, async () => calls++)).toBeFalse();
    expect(calls).toBe(0); expect(ed.tried()).toBeTrue();

    expect(await ed.submit(true, async () => { throw new Error('Choose either TLS or SSL, not both.'); })).toBeFalse();
    expect(ed.open()).toBeTrue(); expect(ed.error()).toBe('Choose either TLS or SSL, not both.');
  });
});
