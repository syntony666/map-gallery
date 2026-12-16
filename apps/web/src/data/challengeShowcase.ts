/**
 * Demo-only showcase content for the open-cadence challenge share board.
 * Photos live in public/showcase/<eventId>/ — swap the files to update.
 */
export type ShowcaseComment = {
  user: string;
  text: string;
  timeAgo: string;
  likes: number;
};

export type ShowcasePhoto = {
  /** Checkpoint seq — the card resolves name/county from the event. */
  seq: number;
  image: string;
  /** YYYY-MM-DD */
  date: string;
  comments: ShowcaseComment[];
};

export type ShowcasePerson = {
  id: string;
  name: string;
  /** Avatar tint (CSS color) behind the first-character avatar. */
  color: string;
  photos: ShowcasePhoto[];
};

const DIR = "/showcase/taiwan-lighthouse-tour";

/** Comments for your own check-in photos, keyed by event then checkpoint seq. */
export const OWN_COMMENTS: Record<string, Record<number, ShowcaseComment[]>> = {
  "taiwan-lighthouse-tour": {
    1: [
      { user: "mor_chang", text: "極北點到手！黑白相間最好認", timeAgo: "1 週前", likes: 8 },
      { user: "wind_rider", text: "北海岸風大，拍完記得抓穩帽子", timeAgo: "1 週前", likes: 5 },
    ],
    2: [
      { user: "fish_around", text: "三貂角展望台視野超遼闊", timeAgo: "6 天前", likes: 6 },
      { user: "tsai_tsai", text: "東北角的海真的很藍", timeAgo: "6 天前", likes: 4 },
    ],
    3: [
      { user: "beach_bum99", text: "最南點的白燈塔永遠經典", timeAgo: "3 天前", likes: 12 },
      { user: "mor_chang", text: "墾丁的藍天配白塔太犯規", timeAgo: "3 天前", likes: 7 },
    ],
    4: [
      { user: "阿睿", text: "沙丘裡的鐵塔也太特別", timeAgo: "1 天前", likes: 9 },
      { user: "小勻", text: "四極點集滿，恭喜完成！", timeAgo: "1 天前", likes: 15 },
    ],
  },
};

export const CHALLENGE_SHOWCASE: Record<string, ShowcasePerson[]> = {
  "taiwan-lighthouse-tour": [
    {
      id: "yun",
      name: "小勻",
      color: "#e8927c",
      photos: [
        {
          seq: 1,
          image: `${DIR}/yun-01.webp`,
          date: "2026-09-05",
          comments: [
            { user: "mor_chang", text: "台灣極北點！好想去", timeAgo: "3 個月前", likes: 12 },
            { user: "beach_bum99", text: "黑白塔身真的好好拍", timeAgo: "3 個月前", likes: 5 },
          ],
        },
        {
          seq: 2,
          image: `${DIR}/yun-02.webp`,
          date: "2026-09-13",
          comments: [
            { user: "fish_around", text: "三貂角的展望台超遼闊", timeAgo: "2 個月前", likes: 8 },
            { user: "小勻", text: "爬到上面腿好酸哈哈", timeAgo: "2 個月前", likes: 3 },
          ],
        },
        {
          seq: 3,
          image: `${DIR}/yun-03.webp`,
          date: "2026-09-20",
          comments: [
            { user: "tsai_tsai", text: "墾丁的太陽有夠大", timeAgo: "2 個月前", likes: 15 },
            { user: "mor_chang", text: "這天氣也太好了吧", timeAgo: "2 個月前", likes: 6 },
          ],
        },
        {
          seq: 4,
          image: `${DIR}/yun-04.webp`,
          date: "2026-10-04",
          comments: [
            { user: "beach_bum99", text: "國聖港燈塔沙丘感超特別", timeAgo: "2 個月前", likes: 9 },
            { user: "tsai_tsai", text: "四極點制霸恭喜！", timeAgo: "2 個月前", likes: 21 },
          ],
        },
      ],
    },
    {
      id: "ray",
      name: "阿睿",
      color: "#7c9ce8",
      photos: [
        {
          seq: 1,
          image: `${DIR}/ray-01.webp`,
          date: "2026-10-11",
          comments: [
            { user: "小勻", text: "你也開始環島集章啦", timeAgo: "1 個月前", likes: 4 },
            { user: "wind_rider", text: "北海岸風超大要小心", timeAgo: "1 個月前", likes: 7 },
          ],
        },
        {
          seq: 2,
          image: `${DIR}/ray-02.webp`,
          date: "2026-10-18",
          comments: [
            { user: "fish_around", text: "順時針第二站！", timeAgo: "1 個月前", likes: 3 },
            { user: "小勻", text: "這張海天一線好美", timeAgo: "1 個月前", likes: 10 },
          ],
        },
        {
          seq: 3,
          image: `${DIR}/ray-03.webp`,
          date: "2026-11-01",
          comments: [
            { user: "beach_bum99", text: "鵝鑾鼻的純白塔身永遠經典", timeAgo: "1 個月前", likes: 14 },
          ],
        },
        {
          seq: 4,
          image: `${DIR}/ray-04.webp`,
          date: "2026-11-08",
          comments: [
            { user: "mor_chang", text: "七股沙漠裡的燈塔耶", timeAgo: "1 個月前", likes: 6 },
            { user: "小勻", text: "恭喜完成環島燈塔挑戰！", timeAgo: "1 個月前", likes: 18 },
          ],
        },
      ],
    },
    {
      id: "fish",
      name: "魚板",
      color: "#7cc4a8",
      photos: [
        {
          seq: 1,
          image: `${DIR}/fish-01.webp`,
          date: "2026-11-22",
          comments: [
            { user: "wind_rider", text: "從最北開始，好有儀式感", timeAgo: "2 週前", likes: 5 },
          ],
        },
        {
          seq: 2,
          image: `${DIR}/fish-02.webp`,
          date: "2026-11-23",
          comments: [
            { user: "tsai_tsai", text: "東北角海岸線真的看不膩", timeAgo: "2 週前", likes: 8 },
            { user: "fish_around", text: "自己按讚自己的環島行", timeAgo: "2 週前", likes: 2 },
          ],
        },
        {
          seq: 3,
          image: `${DIR}/fish-03.webp`,
          date: "2026-11-29",
          comments: [
            { user: "beach_bum99", text: "最南點達成！", timeAgo: "1 週前", likes: 11 },
            { user: "mor_chang", text: "藍天白雲配白燈塔絕配", timeAgo: "1 週前", likes: 4 },
          ],
        },
        {
          seq: 4,
          image: `${DIR}/fish-04.webp`,
          date: "2026-12-06",
          comments: [
            { user: "阿睿", text: "最後一站！完成恭喜", timeAgo: "1 天前", likes: 9 },
            { user: "小勻", text: "慢遊環島就是最棒的玩法", timeAgo: "1 天前", likes: 7 },
          ],
        },
      ],
    },
  ],
};
