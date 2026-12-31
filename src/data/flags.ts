const files = import.meta.glob(
  '/node_modules/flag-icons/flags/4x3/{id,my,th,jp,cn,kr,in,sa,tr,au,nz,fr,de,it,gb,nl,eg,za,ng,us,ca,mx,br,ar,sg,ph,vn,bn,pk,ae,qa,es,pt,ch,se,gr,ru,ma,ke,gh,dz,cu,jm,pe,cl,co,pg,fj}.svg',
  { query: '?url', import: 'default', eager: true },
) as Record<string, string>;

export const flagUrl = (code: string): string =>
  files[`/node_modules/flag-icons/flags/4x3/${code}.svg`];
