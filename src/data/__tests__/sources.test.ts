import { KR_REGIONS } from '@/data/kr/regions';
import { SAMPLE_PLACES } from '@/data/sample/places';
import { guessFoodTags } from '@/data/sources/foodTags';
import { SampleSource } from '@/data/sources/SampleSource';
import { parseItems, stripHtml, toPlace, TourApiSource } from '@/data/sources/TourApiSource';

const region = KR_REGIONS[0]!;
const ok = (item: unknown) =>
  JSON.stringify({
    response: { header: { resultCode: '0000' }, body: { items: item ? { item } : '' } },
  });
const raw = { contentid: '1', title: '경복궁', mapx: '126.97', mapy: '37.57', firstimage: 'http://a/b.jpg' };

function fakeFetch(body: string, status = 200) {
  const urls: string[] = [];
  const impl = (async (url: string) => {
    urls.push(url);
    return { ok: status === 200, status, text: async () => body };
  }) as unknown as typeof fetch;
  return { urls, impl };
}

describe('built-in data', () => {
  it.each(KR_REGIONS.map((r) => [r.name, r.code]))('%s has valid, unique places', (_, code) => {
    const sample = SAMPLE_PLACES[code]!;
    const all = [...sample.attractions, ...sample.foods, ...sample.festivals];
    expect(sample.attractions.length).toBeGreaterThanOrEqual(7);
    expect(sample.foods.length).toBeGreaterThanOrEqual(4);
    expect(new Set(all.map(([name]) => name)).size).toBe(all.length);
    for (const [, lat, lng] of all) {
      expect(lat).toBeGreaterThan(33);
      expect(lat).toBeLessThan(38.7);
      expect(lng).toBeGreaterThan(125.9);
      expect(lng).toBeLessThan(129.7);
    }
  });

  it('only returns festivals held around that month', async () => {
    const source = new SampleSource();
    const may = await source.findPlaces({ region, category: 'event', date: '2027-05-10' });
    const aug = await source.findPlaces({ region, category: 'event', date: '2027-08-10' });
    expect(may.map((p) => p.name)).toEqual(['연등회']);
    expect(aug).toEqual([]);
  });
});

describe('TourAPI parsing', () => {
  it('handles lists, a single item and empty results', () => {
    expect(parseItems(ok([raw, raw]))).toHaveLength(2);
    expect(parseItems(ok(raw))).toHaveLength(1);
    expect(parseItems(ok(null))).toEqual([]);
  });

  it('throws on XML errors and error codes', () => {
    expect(() => parseItems('<OpenAPI_ServiceResponse/>')).toThrow();
    expect(() => parseItems('{"response":{"header":{"resultCode":"0010"}}}')).toThrow('0010');
  });

  it('maps fields and drops items without coordinates', () => {
    expect(toPlace(raw, 'attraction')).toMatchObject({
      name: '경복궁',
      location: { lat: 37.57, lng: 126.97 },
      imageUrl: 'https://a/b.jpg',
    });
    expect(toPlace({ ...raw, mapx: '' }, 'attraction')).toBeNull();
  });

  it('strips HTML and guesses food types from the name', () => {
    expect(stripHtml('a<br>b <b>c</b>&amp;')).toBe('a\nb c&');
    expect(guessFoodTags('속초 물회 횟집')).toEqual(['seafood']);
    expect(guessFoodTags('할머니 손두부')).toEqual([]);
  });
});

describe('TourApiSource', () => {
  it('keeps only festivals open on the date', async () => {
    const { impl } = fakeFetch(
      ok([
        { ...raw, contentid: '1', eventstartdate: '20270501', eventenddate: '20270510' },
        { ...raw, contentid: '2', eventstartdate: '20270511', eventenddate: '20270512' },
      ]),
    );
    const events = await new TourApiSource('k', impl).findPlaces({
      region, category: 'event', date: '2027-05-10',
    });
    expect(events.map((e) => e.id)).toEqual(['1']);
  });

  it('uses the location search nearby and caches repeated requests', async () => {
    const { impl, urls } = fakeFetch(ok(raw));
    const source = new TourApiSource('a+b/c=', impl);
    const query = {
      region, category: 'restaurant', near: { lat: 37.57, lng: 126.97 }, radiusKm: 10,
    } as const;
    await source.findPlaces(query);
    await source.findPlaces(query);
    expect(urls).toHaveLength(1);
    expect(urls[0]).toContain('/locationBasedList2?');
    expect(urls[0]).toContain('radius=10000');
    expect(urls[0]).toContain('serviceKey=a%2Bb%2Fc%3D');
  });

  it('does not double-encode an encoded key and does not cache failures', async () => {
    const { impl, urls } = fakeFetch('', 500);
    const source = new TourApiSource('a%2Bb', impl);
    const query = { region, category: 'restaurant' } as const;
    await expect(source.findPlaces(query)).rejects.toThrow('500');
    await expect(source.findPlaces(query)).rejects.toThrow('500');
    expect(urls).toHaveLength(2);
    expect(urls[0]).toContain('serviceKey=a%2Bb');
  });
});
