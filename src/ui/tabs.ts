export interface Tab {
  path: string;
  name: string;
  comingNext: string;
  icon: readonly string[];
}

export const tabs: readonly Tab[] = [
  {
    path: '/',
    name: 'Home',
    comingNext: 'Your level, your XP and today’s calories will show here.',
    icon: [
      '.....#.....',
      '....###....',
      '...#####...',
      '..#######..',
      '.#########.',
      '###########',
      '.#########.',
      '.###...###.',
      '.###...###.',
      '.###...###.',
    ],
  },
  {
    path: '/diary',
    name: 'Diary',
    comingNext: 'You’ll log your meals here.',
    icon: [
      '.#########.',
      '##.########',
      '##.#.....##',
      '##.########',
      '##.#.....##',
      '##.########',
      '##.########',
      '##.########',
      '##.########',
      '.#########.',
    ],
  },
  {
    path: '/trophies',
    name: 'Trophies',
    comingNext: 'The trophies you earn will be on display here.',
    icon: [
      '..#######..',
      '###########',
      '#.#######.#',
      '###########',
      '..#######..',
      '...#####...',
      '....###....',
      '.....#.....',
      '...#####...',
      '...#####...',
    ],
  },
  {
    path: '/me',
    name: 'Me',
    comingNext: 'Your details and calorie goal will live here.',
    icon: [
      '...#####...',
      '...#####...',
      '...#####...',
      '...#####...',
      '....###....',
      '..#######..',
      '.#########.',
      '###########',
      '###########',
      '###########',
    ],
  },
];
