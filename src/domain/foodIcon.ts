import type { Category } from './item'

/**
 * [Chain of Responsibility 패턴] 식재료 이름에 어울리는 아이콘을 찾습니다.
 * 요청을 처리할 수 있는 처리기가 나올 때까지 다음 처리기로 넘깁니다.
 * - Handler: IconHandler
 * - ConcreteHandler: ExactNameHandler → KeywordHandler → CategoryHandler
 * - Client: ItemCard (foodIcon.resolve 호출)
 */
export interface IconRequest {
  name: string
  category: Category
}

abstract class IconHandler {
  private next?: IconHandler

  setNext<T extends IconHandler>(next: T): T {
    this.next = next
    return next
  }

  resolve(request: IconRequest): string {
    return this.handle(request) ?? this.next?.resolve(request) ?? 'jar'
  }

  /** 처리할 수 없으면 undefined를 돌려 다음 처리기에 넘깁니다. */
  protected abstract handle(request: IconRequest): string | undefined
}

const normalize = (name: string) => name.replace(/\s+/g, '').toLowerCase()

/** 한 글자 이름처럼 다른 단어에 섞이기 쉬운 이름은 정확히 같을 때만 처리합니다. (배 ≠ 배추) */
export class ExactNameHandler extends IconHandler {
  private readonly names: Record<string, string>

  constructor(names: Record<string, string>) {
    super()
    this.names = names
  }

  protected handle({ name }: IconRequest) {
    return this.names[normalize(name)]
  }
}

/** 이름에 포함된 낱말로 찾습니다. 여러 개가 맞으면 가장 긴 낱말을 고릅니다. (고추장 > 고추) */
export class KeywordHandler extends IconHandler {
  private readonly keywords: [string, string][]

  constructor(table: Record<string, string[]>) {
    super()
    this.keywords = Object.entries(table)
      .flatMap(([icon, words]) => words.map((word): [string, string] => [word, icon]))
      .sort(([a], [b]) => b.length - a.length)
  }

  protected handle({ name }: IconRequest) {
    const target = normalize(name)
    return this.keywords.find(([word]) => target.includes(word))?.[1]
  }
}

/** 마지막 처리기: 분류의 기본 아이콘 */
export class CategoryHandler extends IconHandler {
  private readonly defaults: Record<Category, string>

  constructor(defaults: Record<Category, string>) {
    super()
    this.defaults = defaults
  }

  protected handle({ category }: IconRequest) {
    return this.defaults[category]
  }
}

const exact = new ExactNameHandler({
  배: 'pear', 파: 'leafy_green', 굴: 'oyster', 게: 'crab', 밤: 'chestnut',
  밥: 'cooked_rice', 귤: 'tangerine', 국: 'steaming_bowl', 빵: 'bread', 쌀: 'cooked_rice',
})

const keyword = new KeywordHandler({
  cut_of_meat: ['소고기', '쇠고기', '한우', '돼지', '삼겹', '목살', '등심', '안심', '갈비', '불고기', '차돌', '양지', '스테이크', '고기', '다짐육', '대패'],
  poultry_leg: ['닭', '치킨', '오리'],
  bacon: ['베이컨', '햄', '스팸', '소시지'],
  fish: ['생선', '고등어', '연어', '갈치', '참치', '꽁치', '삼치', '명태', '동태', '조기', '광어', '우럭', '멸치'],
  shrimp: ['새우'],
  squid: ['오징어', '문어', '낙지', '주꾸미', '쭈꾸미'],
  crab: ['꽃게', '대게', '킹크랩', '게살'],
  oyster: ['조개', '바지락', '홍합', '전복', '가리비'],
  leafy_green: ['상추', '시금치', '배추', '양배추', '깻잎', '케일', '청경채', '부추', '미나리', '쑥갓', '샐러드', '대파', '쪽파'],
  carrot: ['당근'],
  onion: ['양파'],
  garlic: ['마늘'],
  potato: ['감자'],
  roasted_sweet_potato: ['고구마'],
  tomato: ['토마토'],
  cucumber: ['오이', '호박', '주키니'],
  hot_pepper: ['고추', '청양'],
  bell_pepper: ['파프리카', '피망'],
  brown_mushroom: ['버섯'],
  broccoli: ['브로콜리'],
  ear_of_corn: ['옥수수'],
  eggplant: ['가지'],
  avocado: ['아보카도'],
  red_apple: ['사과'],
  green_apple: ['풋사과', '청사과'],
  banana: ['바나나'],
  strawberry: ['딸기'],
  grapes: ['포도', '샤인머스캣'],
  tangerine: ['오렌지', '한라봉', '천혜향', '자몽', '감귤'],
  lemon: ['레몬', '라임'],
  watermelon: ['수박'],
  peach: ['복숭아', '자두'],
  kiwi_fruit: ['키위'],
  cherries: ['체리'],
  blueberries: ['블루베리'],
  mango: ['망고'],
  pineapple: ['파인애플'],
  melon: ['멜론', '참외'],
  glass_of_milk: ['우유', '라떼', '두유', '요거트', '요구르트'],
  cheese_wedge: ['치즈'],
  butter: ['버터'],
  egg: ['계란', '달걀', '메추리알'],
  bread: ['식빵', '모닝빵', '베이글'],
  baguette_bread: ['바게트'],
  croissant: ['크루아상', '크로와상'],
  cooked_rice: ['햇반', '떡'],
  canned_food: ['통조림', '캔'],
  beverage_box: ['주스', '쥬스', '음료'],
  jar: ['김치', '소스', '잼', '반찬', '된장', '고추장', '쌈장', '케첩', '마요'],
  pizza: ['피자'],
  dumpling: ['만두'],
  steaming_bowl: ['라면', '찌개', '국수'],
  chestnut: ['견과', '아몬드', '호두', '땅콩'],
  ice: ['얼음', '아이스'],
})

const byCategory = new CategoryHandler({
  meat: 'cut_of_meat', seafood: 'fish', vegetable: 'leafy_green',
  fruit: 'red_apple', dairy: 'glass_of_milk', etc: 'jar',
})

exact.setNext(keyword).setNext(byCategory)

/** 사슬의 시작점. 아이콘 이름(public/food/{이름}.png)을 돌려줍니다. */
export const foodIcon: { resolve(request: IconRequest): string } = exact
