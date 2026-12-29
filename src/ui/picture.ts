/** Pictures live in public/art, one app pixel per picture pixel unless a screen says otherwise. */
export const picture = (name: string) => `${import.meta.env.BASE_URL}art/${name}.png`;
