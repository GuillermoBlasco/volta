import { club } from './club.mjs';
import { courts, hall } from './hall.mjs';
import { first, second, third } from './storeys.mjs';
import { spa, studio } from './studio.mjs';
export const house = () => [spa(), studio(hall()), first(), second(), third(), club(), courts()];
