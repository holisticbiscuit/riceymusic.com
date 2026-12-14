// The Services quote rule: £80 a track; stem mastering £80 + £10 a stem, per track;
// mixing & mastering £300 a track. No upper limit on tracks or stems.
export type Id = 'master' | 'stems' | 'mixmaster'
export const perTrack = (id: Id, stems: number) => (id === 'master' ? 80 : id === 'stems' ? 80 + 10 * stems : 300)
export const quote = (id: Id, tracks: number, stems: number) => perTrack(id, stems) * tracks
export const gbp = (n: number) => `£${n.toLocaleString('en-GB')}`
