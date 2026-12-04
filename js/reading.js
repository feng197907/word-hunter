/* 阅读闯关：短文 + 选择题 / 判断题
   题目来源：《星火英语 小学英语阅读训练 100 篇》四年级
   首批收录 10 篇（原书 Passage 9 为句子排序题，交互另做，暂未收录） */
var READING = [{
  id: 1,
  level: "基础",
  title: "About me",
  titleZh: "关于我",
  text: "Hello! My name is Peter. I'm ten years old. I'm 1.46 metres tall. I like blue best. Now I'm wearing a blue T-shirt. I like English. It's my favourite subject. I like pizza and dumplings. They're my favourite food. But I don't like hamburgers. I like playing football, and I often watch football matches on TV with my father.",
  words: [{
    en: "metre",
    ipa: "/ˈmiːtə(r)/",
    pos: "n.",
    zh: "米"
  }, {
    en: "dumpling",
    ipa: "/ˈdʌmplɪŋ/",
    pos: "n.",
    zh: "饺子"
  }, {
    en: "favourite",
    ipa: "/ˈfeɪvərɪt/",
    pos: "a.",
    zh: "最喜欢的"
  }, {
    en: "match",
    ipa: "/mætʃ/",
    pos: "n.",
    zh: "比赛"
  }],
  qtype: "choice",
  questions: [{
    stem: "How old is Peter?",
    options: ["10.", "11.", "12."],
    answer: 0
  }, {
    stem: "How tall is Peter?",
    options: ["136 cm.", "146 cm.", "156 cm."],
    answer: 1
  }, {
    stem: "What's Peter's favourite subject?",
    options: ["Chinese.", "Maths.", "English."],
    answer: 2
  }, {
    stem: "Peter doesn't like ____.",
    options: ["pizza", "dumplings", "hamburgers"],
    answer: 2
  }, {
    stem: "Peter likes playing ____.",
    options: ["chess", "football", "cards"],
    answer: 1
  }]
}, {
  id: 2,
  level: "基础",
  title: "Three good friends",
  titleZh: "三个好朋友",
  text: "Jack, Mike and Tim are good friends. They're in the same class. On Fridays, they have PE. They often play sports together. And basketball is their favourite sport. Jack studies hard. He usually reads books in the morning. Mike is very helpful at home. He often helps to wash the dishes after dinner. Tim likes drawing very much. He can draw very well.",
  words: [{
    en: "sport",
    ipa: "/spɔːt/",
    pos: "n.",
    zh: "运动"
  }, {
    en: "usually",
    ipa: "/ˈjuːʒuəli/",
    pos: "ad.",
    zh: "通常"
  }, {
    en: "helpful",
    ipa: "/ˈhelpfl/",
    pos: "a.",
    zh: "乐于帮助的"
  }, {
    en: "wash",
    ipa: "/wɒʃ/",
    pos: "v.",
    zh: "洗"
  }],
  qtype: "choice",
  questions: [{
    stem: "Jack, Mike and Tim have PE on ____.",
    options: ["Mondays", "Tuesdays", "Fridays"],
    answer: 2
  }, {
    stem: "Jack, Mike and Tim like ____ best.",
    options: ["football", "basketball", "ping-pong"],
    answer: 1
  }, {
    stem: "____ usually reads books in the morning.",
    options: ["Jack", "Mike", "Tim"],
    answer: 0
  }, {
    stem: "Mike often ____ after dinner.",
    options: ["cleans the rooms", "washes the dishes", "washes his clothes"],
    answer: 1
  }, {
    stem: "Tim can ____ very well.",
    options: ["sing", "dance", "draw"],
    answer: 2
  }]
}, {
  id: 3,
  level: "基础",
  title: "It's good to walk",
  titleZh: "散步是有好处的",
  text: "There is a group of penguins at a zoo in Japan. They need to take a walk to lose weight. Every day, the 20 penguins there walk 500 metres twice (两次). \"Just like humans, penguins don't exercise much in winter. They become fat easily. So it's good for them to walk,\" says a zookeeper (动物园管理员).",
  words: [{
    en: "penguin",
    ipa: "/ˈpeŋgwɪn/",
    pos: "n.",
    zh: "企鹅"
  }, {
    en: "lose weight",
    ipa: "",
    pos: "",
    zh: "减肥"
  }, {
    en: "human",
    ipa: "/ˈhjuːmən/",
    pos: "n.",
    zh: "人"
  }, {
    en: "become",
    ipa: "/bɪˈkʌm/",
    pos: "linking v.",
    zh: "变得"
  }],
  qtype: "tf",
  questions: [{
    stem: "The penguins take a walk to lose weight.",
    answer: true
  }, {
    stem: "There are 20 penguins at the zoo in Japan.",
    answer: true
  }, {
    stem: "The penguins walk 500 metres a day.",
    answer: false
  }, {
    stem: "The penguins become fat easily in winter.",
    answer: true
  }, {
    stem: "It's not good for the penguins to walk.",
    answer: false
  }]
}, {
  id: 4,
  level: "基础",
  title: "Bill is ill",
  titleZh: "比尔生病了",
  text: "Bill is a pupil. He's eight years old. He likes English. He can play ping-pong and he often goes swimming with his father on Sundays. He goes to school from Monday to Friday. He usually goes by school bus.\n\nToday is Monday. But Bill can't go to school. He is ill. He has a fever and a bad headache. His mother takes him to see a doctor. He has to stay at home for a week.",
  words: [{
    en: "ill",
    ipa: "/ɪl/",
    pos: "a.",
    zh: "有病的"
  }, {
    en: "headache",
    ipa: "/ˈhedeɪk/",
    pos: "n.",
    zh: "头疼"
  }, {
    en: "stay",
    ipa: "/steɪ/",
    pos: "v.",
    zh: "待"
  }],
  qtype: "choice",
  questions: [{
    stem: "How old is Bill?",
    options: ["7.", "8.", "9."],
    answer: 1
  }, {
    stem: "Bill likes ____.",
    options: ["Chinese", "Maths", "English"],
    answer: 2
  }, {
    stem: "Bill can play ____.",
    options: ["ping-pong", "football", "basketball"],
    answer: 0
  }, {
    stem: "Bill usually goes to school ____.",
    options: ["by bike", "on foot", "by school bus"],
    answer: 2
  }, {
    stem: "Bill has a ____ and a bad ____.",
    options: ["fever; cough", "fever; headache", "headache; cough"],
    answer: 1
  }]
}, {
  id: 5,
  level: "基础",
  title: "Mary's pet",
  titleZh: "玛丽的宠物",
  text: "Mary has a pet parrot. Her name is Alice. She's very beautiful. Her feathers are red, green and blue. Every morning, Alice wakes Mary up. Then Mary gets up and gives Alice some rice to eat. Alice can speak. She can say \"Thank you!\" and \"Goodbye!\" Mary likes her very much.",
  words: [{
    en: "feather",
    ipa: "/ˈfeðə(r)/",
    pos: "n.",
    zh: "羽毛"
  }, {
    en: "wake... up",
    ipa: "",
    pos: "",
    zh: "叫醒……"
  }],
  qtype: "tf",
  questions: [{
    stem: "Mary has a pet cat.",
    answer: false
  }, {
    stem: "Alice is very beautiful.",
    answer: true
  }, {
    stem: "Alice's feathers are red, yellow and green.",
    answer: false
  }, {
    stem: "Mary wakes Alice up every morning.",
    answer: false
  }, {
    stem: "Alice can speak English.",
    answer: true
  }]
}, {
  id: 6,
  level: "基础",
  title: "I have a goldfish",
  titleZh: "我有一条金鱼",
  text: "Hi! I'm Jack. I have a goldfish. I call him Xiaoyu. Xiaoyu lives in a fish bowl. He has an orange body. His mouth is small. But he has two big and round eyes. His tail is big, too. He can swim very fast. I give him nice food to eat every day. Sometimes, I tell stories to him. Sometimes, I sing to him. And sometimes, I read to him. I really like him very much.",
  words: [{
    en: "bowl",
    ipa: "/bəʊl/",
    pos: "n.",
    zh: "碗"
  }, {
    en: "sometimes",
    ipa: "/ˈsʌmtaɪmz/",
    pos: "ad.",
    zh: "有时"
  }],
  qtype: "tf",
  questions: [{
    stem: "Xiaoyu lives in a fish bowl.",
    answer: true
  }, {
    stem: "Xiaoyu has a red body.",
    answer: false
  }, {
    stem: "Xiaoyu's mouth is small.",
    answer: true
  }, {
    stem: "Xiaoyu can't swim fast.",
    answer: false
  }, {
    stem: "Jack sometimes reads to Xiaoyu.",
    answer: true
  }]
}, {
  id: 7,
  level: "基础",
  title: "The K Day",
  titleZh: "风筝节",
  text: "Children in the USA like the K Day very much. K is for kites. The K Day is in March this year. On the K Day, lots of children go out into the open air. They take their kites with them. Some kites are very big. Some are small. They are in different colours. Every kite has a long string. To get the kites up, the children need to run. They each want their own kite to be the highest one.",
  words: [{
    en: "March",
    ipa: "/mɑːtʃ/",
    pos: "n.",
    zh: "三月"
  }, {
    en: "different",
    ipa: "/ˈdɪfrənt/",
    pos: "a.",
    zh: "不同的"
  }, {
    en: "string",
    ipa: "/strɪŋ/",
    pos: "n.",
    zh: "线，细绳"
  }],
  qtype: "choice",
  questions: [{
    stem: "Children in ____ like the K Day very much.",
    options: ["the UK", "the USA", "Canada"],
    answer: 1
  }, {
    stem: "What is the \"K\" in the \"K Day\" for?",
    options: ["Kids.", "Keys.", "Kites."],
    answer: 2
  }, {
    stem: "The K Day is in the ____ month of this year.",
    options: ["third", "second", "first"],
    answer: 0
  }, {
    stem: "Every kite has a ____.",
    options: ["long string", "long tail", "big body"],
    answer: 0
  }, {
    stem: "To get the kites up, the children need to ____.",
    options: ["jump", "stand", "run"],
    answer: 2
  }]
}, {
  id: 8,
  level: "基础",
  title: "Mike's room",
  titleZh: "迈克的房间",
  text: "Hello! I'm Mike. This is my room. There is a desk beside the window. I often do my homework there. You can see some books, a ruler, a pen and a vase (花瓶) on it. There are some pretty flowers in the vase. There is a chair beside the desk. I often sit there to watch the beautiful garden outside. On the wall, there is a picture of a lovely cat. I like it very much. There is a football under my bed. In my spare time, I often play football with my friends.",
  words: [{
    en: "lovely",
    ipa: "/ˈlʌvli/",
    pos: "a.",
    zh: "可爱的"
  }, {
    en: "in one's spare time",
    ipa: "",
    pos: "",
    zh: "在某人的空闲时间"
  }],
  qtype: "tf",
  questions: [{
    stem: "Mike's bed is beside the window.",
    answer: false
  }, {
    stem: "There are some books, a ruler, a pen and a vase on Mike's desk.",
    answer: true
  }, {
    stem: "There is a picture of a cat on the wall.",
    answer: true
  }, {
    stem: "There is a doll under Mike's bed.",
    answer: false
  }, {
    stem: "Mike often plays basketball with his friends in his spare time.",
    answer: false
  }]
}, {
  id: 10,
  level: "基础",
  title: "What subjects do you like?",
  titleZh: "你喜欢什么科目？",
  text: "Danny: What subjects do you have, Wang Li?\nWang Li: We have many subjects. Maths, English, Chinese and...\nDanny: What subjects do you like?\nWang Li: I like English and Maths. What about you, Danny?\nDanny: I like English and Maths, too. But I like PE best!\nWang Li: Oh, Ken and Ann have PE today. They will play football together with their PE teacher, Mr Li.\nDanny: That sounds like a lot of fun.",
  words: [{
    en: "like... best",
    ipa: "",
    pos: "",
    zh: "最喜欢……"
  }, {
    en: "sound",
    ipa: "/saʊnd/",
    pos: "linking v.",
    zh: "听起来"
  }],
  qtype: "tf",
  questions: [{
    stem: "Wang Li has many subjects, such as Maths, English and Chinese.",
    answer: true
  }, {
    stem: "Wang Li likes English and Chinese.",
    answer: false
  }, {
    stem: "Danny doesn't like PE.",
    answer: false
  }, {
    stem: "Ken and Ann have PE today.",
    answer: true
  }, {
    stem: "Mr Li is Wang Li's PE teacher.",
    answer: false
  }]
}, {
  id: 11,
  level: "基础",
  title: "The first day of school",
  titleZh: "开学第一天",
  text: "It's the first day of school. Emma wants to go back to school. She wants to see her friends. She wants to meet her new teachers, too.\n\nEmma gets up early in the morning. She washes her face and eats breakfast. Then she goes to school by bus. She sees her friends on the playground. She plays hide-and-seek with them. In the classroom, Emma meets her new English teacher. Her name is Kate Green. Mrs Green is tall and thin. She is nice. She is funny, too. Emma likes her very much.",
  words: [{
    en: "hide-and-seek",
    ipa: "/ˌhaɪd n ˈsiːk/",
    pos: "n.",
    zh: "捉迷藏游戏"
  }, {
    en: "funny",
    ipa: "/ˈfʌni/",
    pos: "a.",
    zh: "有趣的"
  }],
  qtype: "choice",
  questions: [{
    stem: "It's the ____ day of school.",
    options: ["first", "second"],
    answer: 0
  }, {
    stem: "Emma gets up ____ in the morning.",
    options: ["early", "late"],
    answer: 0
  }, {
    stem: "Emma goes to school by ____.",
    options: ["bike", "bus"],
    answer: 1
  }, {
    stem: "Emma meets her new ____ teacher, Kate Green.",
    options: ["English", "Chinese"],
    answer: 0
  }, {
    stem: "Mrs Green is ____.",
    options: ["tall and fat", "tall and thin"],
    answer: 1
  }]
}, {
  id: 12,
  level: "基础",
  title: "At the zoo",
  titleZh: "在动物园",
  text: "Amy, Sam and Adam are having a good time at the zoo. They see many animals there. There are eleven giraffes. They are so tall. And their necks are very long. There are some elephants, too. They are very big and strong. They're eating bananas. They like bananas. Among them, there are two baby elephants. They have short tails but big ears. They are playing with water happily. They are so cute. Oh, look! There is a little monkey! Haha! It is dancing. It's so funny.",
  words: [{
    en: "neck",
    ipa: "/nek/",
    pos: "n.",
    zh: "颈，脖子"
  }, {
    en: "among",
    ipa: "/əˈmʌŋ/",
    pos: "prep.",
    zh: "在……之中"
  }],
  qtype: "choice",
  questions: [{
    stem: "How many giraffes are there at the zoo?",
    options: ["Seven.", "Eleven.", "Twelve."],
    answer: 1
  }, {
    stem: "The giraffes have long ____.",
    options: ["necks", "tails", "ears"],
    answer: 0
  }, {
    stem: "The elephants are eating ____.",
    options: ["apples", "leaves", "bananas"],
    answer: 2
  }, {
    stem: "The two baby elephants have ____.",
    options: ["long tails but small ears", "short tails but big ears", "big tails and big ears"],
    answer: 1
  }, {
    stem: "What is the little monkey doing?",
    options: ["Sleeping.", "Eating.", "Dancing."],
    answer: 2
  }]
}, {
  id: 13,
  level: "基础",
  title: "Where's the hat?",
  titleZh: "帽子在哪里？",
  text: "Panpan is a cute panda. He has a lovely hat. He likes wearing it very much.\nAfter breakfast, Panpan takes his hat off and begins to play a game with it. But ten minutes later, he can't find the hat. Where is it? Panpan thinks hard. He looks up and down, and walks here and there. But he can't find his hat, either.\nJust at this moment, Panpan's mother comes in. When she sees Panpan, she cries, \"Oh, the hat is on your head.\"",
  words: [{
    en: "take... off",
    ipa: "",
    pos: "",
    zh: "摘下（帽子等）"
  }, {
    en: "cry",
    ipa: "/kraɪ/",
    pos: "v.",
    zh: "喊叫"
  }, {
    en: "either",
    ipa: "/ˈaɪðə(r)/",
    pos: "ad.",
    zh: "也"
  }],
  qtype: "tf",
  questions: [{
    stem: "Panpan is a panda.",
    answer: true
  }, {
    stem: "Panpan has a lovely hat.",
    answer: true
  }, {
    stem: "Panpan plays a game before breakfast.",
    answer: false
  }, {
    stem: "Panpan's father helps find the hat.",
    answer: false
  }, {
    stem: "The hat is on Panpan's head.",
    answer: true
  }]
}, {
  id: 14,
  level: "基础",
  title: "I can't cook it",
  titleZh: "我煮不了它",
  text: "It is a sunny day in spring. Mr Cat fishes by the lake. Suddenly, the fishing rod (钓鱼竿) moves. \"Great! Oh, it is so heavy!\" Mr Cat says happily. After about ten seconds, he pulls the fish out of the water. \"Oh, what a big fish!\" he cheers (欢呼). But he throws the fish into the lake and then goes on fishing.\nMiss Rabbit passes by. \"Why do you throw the fish back into the lake?\" she asks.\n\"Because my pan (平底锅) is too small. I can't cook it,\" Mr Cat answers.",
  words: [{
    en: "spring",
    ipa: "/sprɪŋ/",
    pos: "n.",
    zh: "春天"
  }, {
    en: "second",
    ipa: "/ˈsekənd/",
    pos: "n.",
    zh: "秒"
  }, {
    en: "fish",
    ipa: "/fɪʃ/",
    pos: "v.",
    zh: "钓鱼"
  }, {
    en: "pull",
    ipa: "/pʊl/",
    pos: "v.",
    zh: "拉；拽"
  }],
  qtype: "choice",
  questions: [{
    stem: "Where does Mr Cat fish?",
    options: ["By the river.", "By the lake.", "By the sea."],
    answer: 1
  }, {
    stem: "Mr Cat is ____ when he pulls the big fish out of the water.",
    options: ["happy", "hungry", "unhappy"],
    answer: 0
  }, {
    stem: "Why CAN'T Mr Cat cook the big fish?",
    options: ["Because he doesn't like the fish.", "Because the fish is heavy.", "Because his pan is too small."],
    answer: 2
  }]
}, {
  id: 15,
  level: "基础",
  title: "Two dogs",
  titleZh: "两只狗",
  text: "I have a good friend. His name is Cookie. He is a toy dog. He looks very funny. He has a black nose and two small eyes. His ears are orange. I like him very much. I play with him every day.\nOne day, Mum brings a real dog Duke back home. As soon as Duke sees Cookie, he runs towards Cookie and then sniffs him. But Cookie just sits there. Then Duke begins to bark. Haha! He must think Cookie is a real dog, too. How interesting!",
  words: [{
    en: "towards",
    ipa: "/təˈwɔːdz/",
    pos: "prep.",
    zh: "朝；向"
  }, {
    en: "bark",
    ipa: "/bɑːk/",
    pos: "v.",
    zh: "（狗）吠叫"
  }, {
    en: "sniff",
    ipa: "/snɪf/",
    pos: "v.",
    zh: "嗅，闻"
  }],
  qtype: "tf",
  questions: [{
    stem: "Cookie is a toy dog.",
    answer: true
  }, {
    stem: "Cookie has a brown nose.",
    answer: false
  }, {
    stem: "I like Cookie very much.",
    answer: true
  }, {
    stem: "Dad brings a real dog Duke back home one day.",
    answer: false
  }, {
    stem: "Cookie barks when Duke sniffs him.",
    answer: false
  }]
}, {
  id: 16,
  level: "基础",
  title: "My birthday",
  titleZh: "我的生日",
  text: "Hello, everyone! I'm Alice. Today is July 12th. It's my birthday. And the weather is sunny. I'm so happy.\nI get many beautiful birthday gifts. They are all from my good friends. The doll is from Ann. The lovely teddy bear is from Peter. It is a big surprise. Oh, there's a schoolbag! It's from Amy. It has a panda on it. How cute!\nI wear my new red dress. It's pretty. Who gives it to me for my birthday? My mum! Mum also takes me to the zoo today. How happy I am!",
  words: [{
    en: "July",
    ipa: "/dʒuˈlaɪ/",
    pos: "n.",
    zh: "七月"
  }, {
    en: "surprise",
    ipa: "/səˈpraɪz/",
    pos: "n.",
    zh: "惊喜"
  }],
  qtype: "tf",
  questions: [{
    stem: "Alice's birthday is on July 12th.",
    answer: true
  }, {
    stem: "It is cloudy today.",
    answer: false
  }, {
    stem: "The lovely teddy bear is from Amy.",
    answer: false
  }, {
    stem: "The schoolbag has a cute panda on it.",
    answer: true
  }, {
    stem: "Alice goes to the zoo with her dad.",
    answer: false
  }]
}, {
  id: 17,
  level: "基础",
  title: "What's in my schoolbag?",
  titleZh: "我的书包里有什么？",
  text: "Hello, I'm Liu Wei. I have a schoolbag. What's in it? Well, there is an English newspaper and an English dictionary. I like English and I do well in it. I have two pens in the schoolbag. I have a photo of my family. I have a notebook for vocabulary. I can write new words on it every day. I have some keys, and I have a letter from Jim. Jim is an American boy. He is my best friend. He gives the schoolbag to me as a gift. I love the schoolbag very much.",
  words: [{
    en: "dictionary",
    ipa: "/ˈdɪkʃənri/",
    pos: "n.",
    zh: "字典；词典"
  }, {
    en: "vocabulary",
    ipa: "/vəˈkæbjələri/",
    pos: "n.",
    zh: "词汇"
  }],
  qtype: "choice",
  questions: [{
    stem: "Liu Wei has an ____ dictionary in his schoolbag.",
    options: ["Chinese", "English", "Japanese"],
    answer: 1
  }, {
    stem: "Liu Wei does well in ____.",
    options: ["English", "maths", "science"],
    answer: 0
  }, {
    stem: "Liu Wei has a photo of his ____ in his schoolbag.",
    options: ["class", "family", "friends"],
    answer: 1
  }, {
    stem: "Liu Wei has a letter from an ____ boy Jim.",
    options: ["Chinese", "English", "American"],
    answer: 2
  }, {
    stem: "Jim gives the schoolbag to Liu Wei as a ____.",
    options: ["gift", "pen", "book"],
    answer: 0
  }]
}, {
  id: 18,
  level: "基础",
  title: "We like spring",
  titleZh: "我们喜欢春天",
  text: "Amy: What a sunny and warm day!\nMike: Yes, it is!\nAmy: Spring is green with flowers and songs. I like it. What about you, Mike?\nMike: I like spring, too. It is warm. And I like to fly kites in this season.\nAmy: Flying kites is good exercise. But I like to plant trees in spring. Every spring, especially on Tree Planting Day, I plant many trees with my family.\nMike: When is Tree Planting Day, Amy?\nAmy: It's on March 12th. Would you like to plant trees together with me then?\nMike: Sure.",
  words: [{
    en: "season",
    ipa: "/ˈsiːzn/",
    pos: "n.",
    zh: "季节"
  }],
  qtype: "tf",
  questions: [{
    stem: "It is sunny and warm today.",
    answer: true
  }, {
    stem: "Both Amy and Mike like spring.",
    answer: true
  }, {
    stem: "Mike likes to plant trees in spring.",
    answer: false
  }, {
    stem: "Amy likes to fly kites in spring.",
    answer: false
  }, {
    stem: "Mike wants to plant trees with Amy on Tree Planting Day.",
    answer: true
  }]
}, {
  id: 19,
  level: "基础",
  title: "My English teacher",
  titleZh: "我的英语老师",
  text: "My English teacher is Miss White. She is twenty-two years old. She is tall and thin. She has long blonde hair. She is funny. To make her class more interesting, she often tells stories to us, sings English songs to us and plays games with us. Sometimes she is very strict. We must listen to her carefully and finish our homework on time. But after class, she is a good friend of us. She often skips with girls and plays basketball with boys. We really like her very much.",
  words: [{
    en: "blonde",
    ipa: "/blɒnd/",
    pos: "a.",
    zh: "（头发）金色的"
  }, {
    en: "skip",
    ipa: "/skɪp/",
    pos: "v.",
    zh: "跳绳"
  }, {
    en: "strict",
    ipa: "/strɪkt/",
    pos: "a.",
    zh: "严厉的"
  }],
  qtype: "choice",
  questions: [{
    stem: "Miss White has long ____ hair.",
    options: ["black", "blonde"],
    answer: 1
  }, {
    stem: "Miss White often sings ____ songs in her class.",
    options: ["English", "Chinese"],
    answer: 0
  }, {
    stem: "Miss White ____ sometimes very strict.",
    options: ["is", "isn't"],
    answer: 0
  }, {
    stem: "Miss White often ____ with girls.",
    options: ["dances", "skips"],
    answer: 1
  }, {
    stem: "Miss White often plays ____ with boys.",
    options: ["basketball", "football"],
    answer: 0
  }]
}, {
  id: 20,
  level: "基础",
  title: "The way to cross the river",
  titleZh: "过河的办法",
  text: "Miss Bird and Mr Duck want to visit their friend, Mr Dog. On the way to Mr Dog's home, they must cross a river.\nThen they get to the river. Miss Bird says to Mr Duck, \"We must fly across the river.\"\n\"No! We must swim across the river,\" says Mr Duck.\nThey can't agree with each other. An old cow walks by. He says, \"You are both right. Birds are good at flying. Ducks are good at swimming. You can cross the river in your own way.\"",
  words: [{
    en: "cross",
    ipa: "/krɒs/",
    pos: "v.",
    zh: "横渡，穿过"
  }, {
    en: "agree",
    ipa: "/əˈɡriː/",
    pos: "v.",
    zh: "同意"
  }, {
    en: "walk by",
    ipa: "",
    pos: "",
    zh: "走过"
  }],
  qtype: "choice",
  questions: [{
    stem: "Miss Bird and Mr Duck want to visit their friend, Mr ____.",
    options: ["Cow", "Dog", "Cat"],
    answer: 1
  }, {
    stem: "They must ____ a river on the way.",
    options: ["cross", "find", "clean"],
    answer: 0
  }, {
    stem: "Miss Bird wants to ____ across the river.",
    options: ["swim", "fly", "walk"],
    answer: 1
  }, {
    stem: "Mr Duck wants to ____ across the river.",
    options: ["swim", "fly", "walk"],
    answer: 0
  }, {
    stem: "Who tells them they can cross the river in their own way?",
    options: ["An old cow.", "Mr Dog.", "Miss Bird."],
    answer: 0
  }]
}, {
  id: 21,
  level: "基础",
  title: "Welcome to my school!",
  titleZh: "欢迎来我的学校！",
  text: "Hello! I'm Nancy. My school is very beautiful. I like my school very much.\nThere is a big playground in my school. We have PE classes on the playground and we often play sports on it, too. Our teaching building has many floors. My classroom is on the fifth floor. It is big and clean. The computer rooms are on the third floor. There is a music room and an art room in the teaching building, too. There is a library next to the teaching building. There are many books in the library. I often read books there.\nWould you like to visit my school? Welcome to my school!",
  words: [{
    en: "building",
    ipa: "/ˈbɪldɪŋ/",
    pos: "n.",
    zh: "楼房"
  }, {
    en: "third",
    ipa: "/θɜːd/",
    pos: "num.",
    zh: "第三"
  }, {
    en: "fifth",
    ipa: "/fɪfθ/",
    pos: "num.",
    zh: "第五"
  }],
  qtype: "tf",
  questions: [{
    stem: "There is a big playground in Nancy's school.",
    answer: true
  }, {
    stem: "Nancy's classroom is on the fourth floor.",
    answer: false
  }, {
    stem: "The computer rooms are on the fifth floor.",
    answer: false
  }, {
    stem: "There is an art room in the teaching building.",
    answer: true
  }, {
    stem: "The library is next to the teaching building.",
    answer: true
  }]
}, {
  id: 22,
  level: "基础",
  title: "Chameleons",
  titleZh: "变色龙",
  text: "Chameleons are a kind of lizard. Some of them live in the rain forests, and some live in the deserts. A chameleon has very useful eyes. Its eyes can rotate (旋转) 360 degrees, so they allow the chameleon to see things behind its back! Its tail is very useful, too. It is flexible and strong, so the chameleon can grasp things with its tail. The most interesting thing about a chameleon is that it can change its skin colour. Can every chameleon change its skin colour? No, some chameleons can't.",
  words: [{
    en: "chameleon",
    ipa: "/kəˈmiːliən/",
    pos: "n.",
    zh: "变色龙"
  }, {
    en: "flexible",
    ipa: "/ˈfleksəbl/",
    pos: "a.",
    zh: "灵活的"
  }, {
    en: "lizard",
    ipa: "/ˈlɪzəd/",
    pos: "n.",
    zh: "蜥蜴"
  }, {
    en: "grasp",
    ipa: "/ɡrɑːsp/",
    pos: "v.",
    zh: "抓紧"
  }],
  qtype: "tf",
  questions: [{
    stem: "All the chameleons live in the rain forests.",
    answer: false
  }, {
    stem: "The chameleon can see things behind its back.",
    answer: true
  }, {
    stem: "The tail of the chameleon is flexible and strong.",
    answer: true
  }, {
    stem: "The chameleon grasps things with its feet.",
    answer: false
  }, {
    stem: "Every chameleon can change its skin colour.",
    answer: false
  }]
}, {
  id: 23,
  level: "基础",
  title: "Two goats",
  titleZh: "两只山羊",
  text: "Two goats both want to cross a narrow bridge. They start from the opposite (对面的) ends of the bridge, but it is not wide enough for them to cross at the same time.\nMeeting in the middle of the bridge, neither of them would give way to the other. They knock horns, and fight for the way. At last, both of them fall into the river below.",
  words: [{
    en: "goat",
    ipa: "/ɡəʊt/",
    pos: "n.",
    zh: "山羊"
  }, {
    en: "neither",
    ipa: "/ˈnaɪðə(r)/",
    pos: "det.",
    zh: "两者都不"
  }, {
    en: "narrow",
    ipa: "/ˈnærəʊ/",
    pos: "a.",
    zh: "狭窄的"
  }, {
    en: "horn",
    ipa: "/hɔːn/",
    pos: "n.",
    zh: "（牛、羊等动物的）角"
  }],
  qtype: "choice",
  questions: [{
    stem: "Two goats both want to cross a narrow ____.",
    options: ["bridge", "road"],
    answer: 0
  }, {
    stem: "It ____ wide enough for two goats to cross at the same time.",
    options: ["is", "is not"],
    answer: 1
  }, {
    stem: "____ of them would give way to the other.",
    options: ["Both", "Neither"],
    answer: 1
  }, {
    stem: "Two goats knock horns, and fight for the ____.",
    options: ["way", "food"],
    answer: 0
  }, {
    stem: "At last, both of the goats fall into the ____ below.",
    options: ["river", "lake"],
    answer: 0
  }]
}, {
  id: 24,
  level: "基础",
  title: "Having a picnic",
  titleZh: "去野餐",
  text: "Mike is going to have a picnic with his best friends this Sunday. He is going to invite Sally, Yongxian, Jiamin, Ben and Jane. He is getting ready for it. He is going to buy some sandwiches, hamburgers, Coke and orange juice. Mike and his friends will have the picnic in a nature park. They can get there by bus. Mike is going to meet his friends at the bus station at eight thirty.",
  words: [{
    en: "invite",
    ipa: "/ɪnˈvaɪt/",
    pos: "v.",
    zh: "邀请"
  }, {
    en: "get ready for",
    ipa: "",
    pos: "",
    zh: "为……做准备"
  }],
  qtype: "tf",
  questions: [{
    stem: "Mike is going to have a picnic this Saturday.",
    answer: false
  }, {
    stem: "Mike will invite his friends to have the picnic.",
    answer: true
  }, {
    stem: "Mike is getting ready for the picnic.",
    answer: true
  }, {
    stem: "Mike is going to buy some salad for the picnic.",
    answer: false
  }, {
    stem: "Mike is going to meet his friends at half past nine.",
    answer: false
  }]
}, {
  id: 25,
  level: "基础",
  title: "A clever panda",
  titleZh: "聪明的熊猫",
  text: "A little panda finds a pumpkin. The pumpkin is too big. He can't take it home. What can he do? At this time he sees a bear riding a bike towards him. At once he has a good idea.\nThe pumpkin looks like a big wheel. Why not roll the pumpkin home? So he begins to roll it. When his mother sees the big pumpkin, she is surprised, \"Oh, dear! How did you bring it home?\"\nThe little panda answers proudly, \"I can't lift it, but I can roll it.\"",
  words: [{
    en: "pumpkin",
    ipa: "/ˈpʌmpkɪn/",
    pos: "n.",
    zh: "南瓜"
  }, {
    en: "wheel",
    ipa: "/wiːl/",
    pos: "n.",
    zh: "轮子"
  }, {
    en: "idea",
    ipa: "/aɪˈdɪə/",
    pos: "n.",
    zh: "想法"
  }, {
    en: "roll",
    ipa: "/rəʊl/",
    pos: "v.",
    zh: "滚动"
  }, {
    en: "lift",
    ipa: "/lɪft/",
    pos: "v.",
    zh: "举起"
  }],
  qtype: "choice",
  questions: [{
    stem: "A little panda finds a ____ pumpkin.",
    options: ["small", "big", "round"],
    answer: 1
  }, {
    stem: "The little panda sees a ____ riding a bike towards him.",
    options: ["bear", "dog", "monkey"],
    answer: 0
  }, {
    stem: "The pumpkin looks like a big ____.",
    options: ["ball", "wheel", "basket"],
    answer: 1
  }, {
    stem: "The panda's mother is ____ when she sees the big pumpkin.",
    options: ["angry", "surprised", "sad"],
    answer: 1
  }, {
    stem: "The little panda can't lift the pumpkin but he can ____ it.",
    options: ["roll", "eat", "sell"],
    answer: 0
  }]
}, {
  id: 26,
  level: "基础",
  title: "My favourite sport",
  titleZh: "我最喜欢的运动",
  text: "Hello, I'm Mingming. My favourite sport is table tennis. I often play it after class.\nTable tennis is one of the most popular sports in China. It's a good way of doing exercise, and it's easy to play. You don't need many skills. But if you want to play it well, it's not so easy. Your eyes, your hands and your steps are all important. I want to play it well. So I have my own teacher to teach me. I work hard on it.",
  words: [{
    en: "popular",
    ipa: "/ˈpɒpjələ(r)/",
    pos: "a.",
    zh: "受欢迎的"
  }, {
    en: "step",
    ipa: "/step/",
    pos: "n.",
    zh: "步伐"
  }, {
    en: "skill",
    ipa: "/skɪl/",
    pos: "n.",
    zh: "技巧"
  }, {
    en: "important",
    ipa: "/ɪmˈpɔːtnt/",
    pos: "a.",
    zh: "重要的"
  }],
  qtype: "tf",
  questions: [{
    stem: "Mingming's favourite sport is basketball.",
    answer: false
  }, {
    stem: "Table tennis is not very popular in China.",
    answer: false
  }, {
    stem: "People don't need many skills to play table tennis.",
    answer: true
  }, {
    stem: "It's not easy to play table tennis well.",
    answer: true
  }, {
    stem: "Eyes aren't important when people play table tennis.",
    answer: false
  }]
}, {
  id: 27,
  level: "基础",
  title: "A bad day",
  titleZh: "糟糕的一天",
  text: "Today is a bad day for Mike. He gets up late in the morning. On the way to his school, he runs into a tree. He hurts his right foot, and drops his schoolbag on the ground. He picks up his schoolbag and runs to the school quickly.\nHe says sorry to his teacher. Then he can't find his pencil box and English book. They're still on the ground near the tree. Poor Mike!",
  words: [{
    en: "run into",
    ipa: "",
    pos: "",
    zh: "撞上"
  }, {
    en: "drop",
    ipa: "/drɒp/",
    pos: "v.",
    zh: "落下，掉下"
  }, {
    en: "poor",
    ipa: "/pɔː(r)/",
    pos: "a.",
    zh: "可怜的"
  }],
  qtype: "choice",
  questions: [{
    stem: "Mike gets up ____ in the morning.",
    options: ["late", "early"],
    answer: 0
  }, {
    stem: "On the way to school, Mike runs into a ____.",
    options: ["tree", "car"],
    answer: 0
  }, {
    stem: "Mike hurts his ____ foot.",
    options: ["left", "right"],
    answer: 1
  }, {
    stem: "What does Mike drop on the ground?",
    options: ["His schoolbag.", "His pencil box."],
    answer: 0
  }, {
    stem: "Where are Mike's pencil box and English book?",
    options: ["In his schoolbag.", "On the ground near the tree."],
    answer: 1
  }]
}, {
  id: 28,
  level: "基础",
  title: "A letter to Grandma",
  titleZh: "给祖母的一封信",
  text: "Dear Grandma,\nHow are you? Thank you for the new shirt. It's so cool. I like it very much. Now I am writing at my new school. This is a nice school. The trees are green, and the flowers are red and yellow. We have a music room, an art room, a computer room, a canteen and a library. The playground is so big. We can have PE classes and play football there. Oh, it's time to go home now. Let me stop here. Welcome to my school and welcome to my home.\nLove,\nJohn",
  words: [{
    en: "cool",
    ipa: "/kuːl/",
    pos: "a.",
    zh: "酷的"
  }, {
    en: "canteen",
    ipa: "/kænˈtiːn/",
    pos: "n.",
    zh: "餐厅"
  }],
  qtype: "tf",
  questions: [{
    stem: "John is writing to his mother.",
    answer: false
  }, {
    stem: "John has a new jacket.",
    answer: false
  }, {
    stem: "John's new school is nice.",
    answer: true
  }, {
    stem: "The playground in John's new school is big.",
    answer: true
  }, {
    stem: "John can play table tennis on the playground.",
    answer: false
  }]
}, {
  id: 29,
  level: "基础",
  title: "Folk music",
  titleZh: "民间音乐",
  text: "Each country has its own folk music. Folk music becomes popular by word of mouth. Folk songs are based on national culture.\nFolk songs can tell historical events. There are many kinds of folk instruments, such as bagpipes (风笛), accordions (手风琴), musical saws (锯琴) and so on.",
  words: [{
    en: "folk music",
    ipa: "",
    pos: "",
    zh: "民间音乐"
  }, {
    en: "culture",
    ipa: "/ˈkʌltʃə(r)/",
    pos: "n.",
    zh: "文化"
  }, {
    en: "historical",
    ipa: "/hɪˈstɒrɪkl/",
    pos: "a.",
    zh: "（有关）历史的"
  }],
  qtype: "choice",
  questions: [{
    stem: "Each country has its own ____.",
    options: ["folk music", "pop music", "classical music"],
    answer: 0
  }, {
    stem: "Folk music becomes popular by ____.",
    options: ["using the Internet", "watching TV", "word of mouth"],
    answer: 2
  }, {
    stem: "Folk songs are based on national ____.",
    options: ["food", "culture", "drink"],
    answer: 1
  }, {
    stem: "Bagpipes, ____ and musical saws are folk instruments.",
    options: ["accordions", "violins", "pianos"],
    answer: 0
  }]
}, {
  id: 30,
  level: "基础",
  title: "A thank-you letter",
  titleZh: "一封感谢信",
  text: "Dear Sally,\nI'm so busy with my job that I have no time for my son, Jim. Thank you for taking care of him. Jim likes to eat fried chicken wings. He doesn't like peas or onions. Oh, hamburgers are his favourite food. He eats one every day. Fruits are good for his health. He likes apples very much. Jim eats two apples a day. Please don't give any alcoholic drinks to Jim. A soft drink is just OK.\nLove,\nPat",
  words: [{
    en: "fried",
    ipa: "/fraɪd/",
    pos: "a.",
    zh: "油炸的"
  }, {
    en: "alcoholic",
    ipa: "/ˌælkəˈhɒlɪk/",
    pos: "a.",
    zh: "含酒精的"
  }, {
    en: "onion",
    ipa: "/ˈʌnjən/",
    pos: "n.",
    zh: "洋葱"
  }, {
    en: "soft drink",
    ipa: "",
    pos: "",
    zh: "（不含酒精的）软饮料"
  }],
  qtype: "choice",
  questions: [{
    stem: "Pat is very ____ with his job.",
    options: ["busy", "lazy", "angry"],
    answer: 0
  }, {
    stem: "Jim likes to eat fried ____.",
    options: ["potatoes", "chicken wings", "eggs"],
    answer: 1
  }, {
    stem: "Jim eats a hamburger ____.",
    options: ["every week", "every day", "once a month"],
    answer: 1
  }, {
    stem: "____ are good for Jim's health.",
    options: ["Candies", "Cakes", "Fruits"],
    answer: 2
  }, {
    stem: "Don't give any alcoholic ____ to Jim.",
    options: ["drinks", "food", "fruits"],
    answer: 0
  }]
}, {
  id: 31,
  level: "基础",
  title: "Sarah's family",
  titleZh: "萨拉一家",
  text: "Sarah is eight years old. She has a sister and her name is Amy. Amy is ten years old. Sarah and Amy are in the same school. Sarah is good at English and Amy is good at Maths. Their father and mother are teachers. Father is an English teacher and Mother is a Chinese teacher. They have got many books at home. Some are English books and some are Chinese books. Sarah and Amy often borrow books from the school library. They all like reading very much.",
  words: [{
    en: "have got",
    ipa: "",
    pos: "",
    zh: "有（= have）"
  }, {
    en: "borrow",
    ipa: "/ˈbɒrəʊ/",
    pos: "v.",
    zh: "借"
  }],
  qtype: "tf",
  questions: [{
    stem: "Sarah is fifteen years old.",
    answer: false
  }, {
    stem: "Sarah and Amy are in the same school.",
    answer: true
  }, {
    stem: "Mother is a Chinese teacher.",
    answer: true
  }, {
    stem: "Sarah and Amy never borrow books from the school library.",
    answer: false
  }, {
    stem: "Sarah and Amy don't like reading books.",
    answer: false
  }]
}, {
  id: 32,
  level: "基础",
  title: "An old English saying",
  titleZh: "一句古老的英语谚语",
  text: "\"Early to bed and early to rise makes a man healthy, wealthy and wise.\" This is an old English saying.\nChildren should have ten hours' sleep every night, or they couldn't do their work very well. They might not be wise. The body needs exercise. Walking, running, swimming and playing ball games are all exercise. Taking exercise is good for our health. Exercise keeps the body strong. Do you like taking exercise? Come to join us!",
  words: [{
    en: "wealthy",
    ipa: "/ˈwelθi/",
    pos: "a.",
    zh: "富有的"
  }, {
    en: "saying",
    ipa: "/ˈseɪɪŋ/",
    pos: "n.",
    zh: "谚语"
  }, {
    en: "wise",
    ipa: "/waɪz/",
    pos: "a.",
    zh: "有智慧的"
  }, {
    en: "might",
    ipa: "/maɪt/",
    pos: "modal v.",
    zh: "可能"
  }],
  qtype: "tf",
  questions: [{
    stem: "Early to bed and early to rise makes people healthy.",
    answer: true
  }, {
    stem: "Children should have nine hours' sleep every night.",
    answer: false
  }, {
    stem: "Our body needs exercise.",
    answer: true
  }, {
    stem: "Walking is not exercise.",
    answer: false
  }, {
    stem: "Exercise keeps the body strong.",
    answer: true
  }]
}, {
  id: 33,
  level: "基础",
  title: "Flying kites",
  titleZh: "放风筝",
  text: "Mr Read is a teacher. His only son Bob is a pupil. Bob is seven years old. He likes to fly kites.\nOne Sunday afternoon, Bob flies kites with his friends. Bob's kite flies higher and higher and drops in the tree. Bob and his friends are worried very much. Then Bob asks his father for help. Mr Read wants to get the kite down from the tree, but he can't. So Bob asks him to make a new one for him. Mr Read agrees. When Bob gets the new kite, he is very glad. He thanks his father for the kite and then goes out to play with his friends.",
  words: [{
    en: "worried",
    ipa: "/ˈwʌrid/",
    pos: "a.",
    zh: "担心的"
  }],
  qtype: "choice",
  questions: [{
    stem: "Mr Read is a ____.",
    options: ["doctor", "worker", "teacher"],
    answer: 2
  }, {
    stem: "Bob is ____ years old.",
    options: ["seven", "ten", "twelve"],
    answer: 0
  }, {
    stem: "Bob flies kites with his ____.",
    options: ["brother", "sister", "friends"],
    answer: 2
  }, {
    stem: "Bob asks Mr Read to ____ for him.",
    options: ["make a new kite", "buy a new kite", "buy a present"],
    answer: 0
  }, {
    stem: "Bob thanks his father because his father ____.",
    options: ["gives him money", "makes a new kite for him", "gets the kite down from the tree"],
    answer: 1
  }]
}, {
  id: 34,
  level: "基础",
  title: "The sports meet in the forest",
  titleZh: "森林里的运动会",
  text: "Today is a nice day. Animals in the forest are having a sports meet.\nRabbit, Dog and Cat are running. Look! Rabbit is the first. Cat is the second and Dog is the third. Monkey and Duck are yelling for them. And look there! Pig, Bear and Goose (鹅) are doing the high jump (跳高). But Pig and Bear can't jump very high because they are both very fat. So Goose is the winner. Here! Tiger and Lion are climbing trees. How fast they are!\nThe sports meet is great. All the animals are very happy.",
  words: [{
    en: "yell for",
    ipa: "",
    pos: "",
    zh: "为……呐喊助威"
  }, {
    en: "winner",
    ipa: "/ˈwɪnə(r)/",
    pos: "n.",
    zh: "获胜者"
  }],
  qtype: "tf",
  questions: [{
    stem: "It is a nice day today.",
    answer: true
  }, {
    stem: "Rabbit runs faster than Cat.",
    answer: true
  }, {
    stem: "Dog runs faster than Cat.",
    answer: false
  }, {
    stem: "Both Pig and Bear can't jump very high.",
    answer: true
  }, {
    stem: "Tiger and Lion are doing the high jump.",
    answer: false
  }]
}, {
  id: 35,
  level: "基础",
  title: "My week",
  titleZh: "我的一周",
  text: "Hello, I'm Tim. I usually have busy weeks.\nSunday is the first day of a week. On Sunday, I stay at home with my parents. I always help my mother do housework. Monday is the second. I start school and have many classes. Tuesday is the third. I often play football with my classmates after school. Wednesday is the fourth. I sometimes fly kites with my friends in the park. Thursday is the fifth. I usually have PE in the afternoon. Friday is the sixth. I often read storybooks at school. Saturday is the seventh. I usually watch TV after dinner.",
  words: [{
    en: "start",
    ipa: "/stɑːt/",
    pos: "v.",
    zh: "开始"
  }],
  qtype: "choice",
  questions: [{
    stem: "Tim stays at home with his parents on ____.",
    options: ["Sunday", "Monday", "Friday"],
    answer: 0
  }, {
    stem: "Tim plays ____ on Tuesday.",
    options: ["ping-pong", "basketball", "football"],
    answer: 2
  }, {
    stem: "Tim sometimes ____ on the fourth day of the week.",
    options: ["flies kites", "plays football", "reads storybooks"],
    answer: 0
  }, {
    stem: "Tim usually has PE on ____ afternoon.",
    options: ["Friday", "Thursday", "Wednesday"],
    answer: 1
  }, {
    stem: "On Saturday, Tim usually ____ after dinner.",
    options: ["does housework", "draws pictures", "watches TV"],
    answer: 2
  }]
}, {
  id: 36,
  level: "基础",
  title: "Fast food",
  titleZh: "快餐",
  text: "Hello! My name is Lily. Let's talk something about fast food.\nFast food becomes very popular now. There are many fast food restaurants in my city. I like fast food. I like to eat hamburgers. And I also like to drink colas. I often go to have fast food with my friends on weekends. I think fast food is delicious. But my parents don't like it. They don't think fast food is healthy. I know I need to eat more fruit and vegetables. I want to keep healthy, too.",
  words: [{
    en: "fast food",
    ipa: "",
    pos: "",
    zh: "快餐"
  }, {
    en: "delicious",
    ipa: "/dɪˈlɪʃəs/",
    pos: "a.",
    zh: "美味的"
  }],
  qtype: "choice",
  questions: [{
    stem: "Fast food becomes very ____ now.",
    options: ["cold", "hot", "popular"],
    answer: 2
  }, {
    stem: "Lily likes to eat ____.",
    options: ["pizza", "cakes", "hamburgers"],
    answer: 2
  }, {
    stem: "On Sunday, Lily often goes to have fast food with her ____.",
    options: ["parents", "friends", "classmates"],
    answer: 1
  }, {
    stem: "Lily thinks fast food is ____.",
    options: ["delicious", "healthy", "cheap"],
    answer: 0
  }, {
    stem: "Lily's parents think fast food is ____.",
    options: ["good", "expensive", "unhealthy（不健康的）"],
    answer: 2
  }]
}, {
  id: 37,
  level: "基础",
  title: "They are classmates",
  titleZh: "他们是同班同学",
  text: "Li Yang, Hayato, John and Alice are classmates. They come from different countries. Li Yang is from China. Hayato is from Japan. John is from Britain and Alice is from France. Now they are all studying in Beijing. Li Yang likes reading. On Saturdays and Sundays, he usually stays in the library and reads books. Hayato likes taking photos. He often goes sightseeing in the holidays. John likes sports. He often plays basketball with his friends. Alice likes seeing films and watching TV. She wants to be a film star.",
  words: [{
    en: "sightseeing",
    ipa: "/ˈsaɪtsiːɪŋ/",
    pos: "n.",
    zh: "观光，游览"
  }],
  qtype: "tf",
  questions: [{
    stem: "John comes from France.",
    answer: false
  }, {
    stem: "Li Yang usually reads books in the library on weekdays.",
    answer: false
  }, {
    stem: "Hayato's hobby is taking photos.",
    answer: true
  }, {
    stem: "John doesn't like taking exercise.",
    answer: false
  }, {
    stem: "Alice likes seeing films and watching TV.",
    answer: true
  }]
}, {
  id: 38,
  level: "基础",
  title: "Tips",
  titleZh: "小费",
  text: "Canadians and Americans usually give tips in places like restaurants and hotels, because people who work in these places usually get low salaries. A tip shows that the customer is pleased with the service. Tips are usually given to people such as taxi drivers, hairdressers, waiters and waitresses. But in China, people do not often give tips.",
  words: [{
    en: "tip",
    ipa: "/tɪp/",
    pos: "n.",
    zh: "小费"
  }, {
    en: "customer",
    ipa: "/ˈkʌstəmə(r)/",
    pos: "n.",
    zh: "顾客"
  }, {
    en: "salary",
    ipa: "/ˈsæləri/",
    pos: "n.",
    zh: "薪金，工资"
  }, {
    en: "hairdresser",
    ipa: "/ˈheədresə(r)/",
    pos: "n.",
    zh: "理发师"
  }],
  qtype: "choice",
  questions: [{
    stem: "____ usually give tips.",
    options: ["Canadians and Japanese", "Americans and Japanese", "Canadians and Americans"],
    answer: 2
  }, {
    stem: "Tips are usually given in places like ____.",
    options: ["schools", "hotels", "hospitals"],
    answer: 1
  }, {
    stem: "A tip shows that the customer is ____ with the service.",
    options: ["pleased", "angry", "upset"],
    answer: 0
  }, {
    stem: "____ can get tips when they are working.",
    options: ["Doctors", "Teachers", "Taxi drivers"],
    answer: 2
  }, {
    stem: "Do people in China often give tips?",
    options: ["Yes, they do.", "No, they don't.", "We don't know."],
    answer: 1
  }]
}, {
  id: 39,
  level: "基础",
  title: "I like doing housework",
  titleZh: "我喜欢做家务",
  text: "Hello, I'm Daming. I like doing housework. I often help my parents do housework, such as washing clothes and watering flowers. I can learn to look after myself by doing housework. Cleaning rooms and windows can make our house clean and tidy. Doing housework is also a kind of exercise. The summer holiday is coming. I'm going to learn how to cook some dishes. My parents will be happy to enjoy them.",
  words: [{
    en: "tidy",
    ipa: "/ˈtaɪdi/",
    pos: "a.",
    zh: "整洁的"
  }, {
    en: "dish",
    ipa: "/dɪʃ/",
    pos: "n.",
    zh: "菜肴；一道菜"
  }],
  qtype: "choice",
  questions: [{
    stem: "Daming can learn to ____ himself by doing housework.",
    options: ["look at", "look after", "look for"],
    answer: 1
  }, {
    stem: "The ____ holiday is coming.",
    options: ["spring", "summer", "winter"],
    answer: 1
  }, {
    stem: "Daming's parents will be happy to enjoy the ____.",
    options: ["dishes", "books", "flowers"],
    answer: 0
  }, {
    stem: "Daming often does housework, such as ____.",
    options: ["watering trees", "mopping the floor", "washing clothes"],
    answer: 2
  }, {
    stem: "Daming is going to learn how to ____.",
    options: ["cook", "clean", "wash"],
    answer: 0
  }]
}, {
  id: 40,
  level: "基础",
  title: "The wolf is coming",
  titleZh: "狼来了",
  text: "A naughty boy looks after a flock of sheep near a village. He lies to the villagers in the far distance three or four times by crying, \"The wolf is coming! The wolf is coming!\" But when the villagers come to help him, he just laughs at them.\nOne day, a wolf comes. The naughty boy is so afraid that he shouts, \"The wolf is coming! The wolf is coming!\" But no one believes him, and no one comes to help him. Many sheep die at last. And the boy will not lie again.",
  words: [{
    en: "naughty",
    ipa: "/ˈnɔːti/",
    pos: "a.",
    zh: "调皮的"
  }, {
    en: "village",
    ipa: "/ˈvɪlɪdʒ/",
    pos: "n.",
    zh: "村庄"
  }, {
    en: "flock",
    ipa: "/flɒk/",
    pos: "n.",
    zh: "（羊或鸟）群"
  }, {
    en: "lie",
    ipa: "/laɪ/",
    pos: "v.",
    zh: "说谎"
  }, {
    en: "believe",
    ipa: "/bɪˈliːv/",
    pos: "v.",
    zh: "相信"
  }],
  qtype: "choice",
  questions: [{
    stem: "The boy is very ____.",
    options: ["shy", "cute", "naughty"],
    answer: 2
  }, {
    stem: "The boy looks after ____ near a village.",
    options: ["sheep", "wolves", "villagers"],
    answer: 0
  }, {
    stem: "The boy ____ at the villagers when they come to help him.",
    options: ["looks", "laughs", "shouts"],
    answer: 1
  }, {
    stem: "____ helps the boy when the wolf comes.",
    options: ["No one", "A villager", "A sheep"],
    answer: 0
  }, {
    stem: "Many ____ die at last.",
    options: ["wolves", "villagers", "sheep"],
    answer: 2
  }]
}, {
  id: 41,
  level: "提升",
  title: "Favourite numbers",
  titleZh: "最喜欢的数字",
  text: "Mary, Nancy, Ron and Kate are good friends. Their favourite numbers are different. Mary's favourite number is 3 and her favourite food is noodles. 5 is Nancy's favourite number, and dumplings are her favourite food. Ron likes rice very much. 7 is his favourite number. Who likes the number 6 best? Oh, Kate does. Kate's father works in a Chinese restaurant. Kate and her father like Chinese food very much and they also like Chinese people. All of them hope that one day they can travel around China together.",
  words: [{
    en: "travel",
    ipa: "/ˈtrævl/",
    pos: "v.",
    zh: "（尤指长途）旅行"
  }],
  qtype: "choice",
  questions: [{
    stem: "What's Mary's favourite number?",
    options: ["3", "5", "7"],
    answer: 0
  }, {
    stem: "What's Nancy's favourite food?",
    options: ["Noodles", "Dumplings", "Rice"],
    answer: 1
  }, {
    stem: "Which food does Ron like?",
    options: ["Rice", "Noodles", "Dumplings"],
    answer: 0
  }, {
    stem: "Where does Kate's father work?",
    options: ["In a Chinese restaurant", "In a hospital", "In a school"],
    answer: 0
  }, {
    stem: "Does Kate like Chinese food?",
    options: ["Yes, she does", "No, she doesn't", "We don't know"],
    answer: 0
  }]
}, {
  id: 42,
  level: "提升",
  title: "Eating healthily",
  titleZh: "吃得健康",
  text: "I'm Xiaowen. I'm very healthy. I think eating healthily is very important.\nFor breakfast, I usually have bread and milk. For lunch, I would like to eat meat, rice and vegetables. In the afternoon, I usually eat an apple and a banana. I often have fish with rice or noodles for dinner.\nFruit and vegetables are good food. They're nutritious(有营养的) and they can make us healthy. I eat them every day, because I want to keep healthy every day.",
  words: [{
    en: "would like",
    ipa: "",
    pos: "",
    zh: "想"
  }],
  qtype: "choice",
  questions: [{
    stem: "What does Xiaowen think of eating healthily?",
    options: ["Easy.", "Important.", "Hard."],
    answer: 1
  }, {
    stem: "What does Xiaowen usually have for breakfast?",
    options: ["Bread and milk.", "Juice and meat.", "Coffee and bread."],
    answer: 0
  }, {
    stem: "Xiaowen would like to eat ____, rice and vegetables for lunch.",
    options: ["fish", "chicken", "meat"],
    answer: 2
  }, {
    stem: "Xiaowen usually eats an ____ and ____ in the afternoon.",
    options: ["orange; a banana", "apple; an orange", "apple; a banana"],
    answer: 2
  }, {
    stem: "Xiaowen often has fish with rice or noodles for ____.",
    options: ["lunch", "dinner", "breakfast"],
    answer: 1
  }]
}, {
  id: 43,
  level: "提升",
  title: "Where is the snowman?",
  titleZh: "雪人在哪里？",
  text: "It's winter. It's very cold. And it's all white outside. Mr Dog and Miss Cat get up early. After breakfast, Mr Dog wants to watch TV. But Miss Cat says, \"It's so beautiful outside. Let's go to make a snowman.\" They make a small snowman. Mr Dog puts his hat on the snowman's head. After that, they feel very hungry. They want to have lunch. They have some meat and a big cake for lunch. Now it's sunny. Mr Dog says, \"The snowman must be very hungry, too. Let's give some cake to him.\" \"All right!\" says Miss Cat. But the snowman isn't there. They can only see the hat on the ground. Where is the snowman?",
  words: [{
    en: "snowman",
    ipa: "/ˈsnəʊmæn/",
    pos: "n.",
    zh: "雪人"
  }],
  qtype: "tf",
  questions: [{
    stem: "It's a cold winter day.",
    answer: true
  }, {
    stem: "Miss Cat and Mr Dog make a small snowman.",
    answer: true
  }, {
    stem: "Mr Dog puts a hat on Miss Cat's head.",
    answer: false
  }, {
    stem: "Miss Cat and Mr Dog have some fish and a big cake for lunch.",
    answer: false
  }, {
    stem: "The snowman melts(融化).",
    answer: true
  }]
}, {
  id: 44,
  level: "提升",
  title: "How to make friends",
  titleZh: "如何交朋友",
  text: "Everyone needs friends. Friends can help us when we have troubles. They are important to us. But how can we make friends?\nFirst, we should be friendly. Smile at others and we can get a smile in return.\nSecond, we should be a good listener. Let our friends share their ideas with us.\nThird, we should help our friends when they are in trouble. A friend in need is a friend indeed(患难见真情).",
  words: [{
    en: "trouble",
    ipa: "/ˈtrʌbl/",
    pos: "n.",
    zh: "困难"
  }, {
    en: "smile",
    ipa: "/smaɪl/",
    pos: "v./n.",
    zh: "微笑"
  }, {
    en: "in return",
    ipa: "",
    pos: "",
    zh: "作为回报"
  }],
  qtype: "tf",
  questions: [{
    stem: "We all need friends.",
    answer: true
  }, {
    stem: "Friends can give us help when we have troubles.",
    answer: true
  }, {
    stem: "There are two ways to make friends in the passage.",
    answer: false
  }, {
    stem: "We can share our ideas with our friends.",
    answer: true
  }, {
    stem: "The passage tells us how to be a good listener.",
    answer: false
  }]
}, {
  id: 45,
  level: "提升",
  title: "Seeing a doctor",
  titleZh: "看医生",
  text: "(Kitty is now in the hospital. She is seeing a doctor.)\nDoctor: What's wrong with you, poor little girl?\nKitty: Oh, Mr Doctor. Something is wrong with one of my teeth. Could you please have a look?\nDoctor: The tooth is bad. I have to pull it out. Please don't eat too many sweets.\nKitty: OK. But I don't want you to pull the tooth out. It hurts.\nDoctor: Well, be brave. It will not hurt for long. And you will feel better soon.\nKitty: All right!",
  words: [{
    en: "tooth",
    ipa: "/tuːθ/",
    pos: "n.",
    zh: "牙齿（teeth 是其复数形式）"
  }, {
    en: "sweet",
    ipa: "/swiːt/",
    pos: "n.",
    zh: "糖果"
  }],
  qtype: "choice",
  questions: [{
    stem: "Where is Kitty now?",
    options: ["In the hospital.", "At her home.", "In her classroom."],
    answer: 0
  }, {
    stem: "Kitty's ____ hurts.",
    options: ["hand", "tooth", "leg"],
    answer: 1
  }, {
    stem: "Mr Doctor has to ____.",
    options: ["be brave", "eat sweets", "pull the bad tooth out"],
    answer: 2
  }, {
    stem: "Mr Doctor asks Kitty not to eat ____.",
    options: ["too much meat", "too many sweets", "vegetables"],
    answer: 1
  }, {
    stem: "Will Kitty feel better soon?",
    options: ["Yes, she will.", "No, she won't.", "We don't know."],
    answer: 0
  }]
}, {
  id: 46,
  level: "提升",
  title: "My dog",
  titleZh: "我的狗",
  text: "Hello, I'm Adam. I have a dog. The dog is my most friendly friend. Its name is Dudu. It's 3 years old. It's not big but it's so cute. It's white and brown. Its eyes are black. The nose is black, too.\nEvery day when I come home, it always jumps to me. I feed it some bones. It likes bones, meat and fruits very much. It also likes to play with balls. I often play with it after dinner. I love it very much.",
  words: [{
    en: "bone",
    ipa: "/bəʊn/",
    pos: "n.",
    zh: "骨头"
  }],
  qtype: "tf",
  questions: [{
    stem: "The dog's name is Dudu.",
    answer: true
  }, {
    stem: "The dog is big.",
    answer: false
  }, {
    stem: "The dog doesn't like bones.",
    answer: false
  }, {
    stem: "The dog likes to play with balls.",
    answer: true
  }, {
    stem: "Adam often plays with Dudu after breakfast.",
    answer: false
  }]
}, {
  id: 47,
  level: "提升",
  title: "Helping others",
  titleZh: "帮助他人",
  text: "One day, Sam sees a girl fall. He wants to help her stand up, but Mum stops him. \"Don't do that. Others will think it was you who knocked her down.\"\nAnother day, Mum finds an oil bottle on the floor, but Sam does nothing about it. She asks Sam, \"Why don't you pick the bottle up?\" Sam answers, \"If I pick it up, you will think it was I who knocked it down.\"\nParents should set a good example to their children. They should tell their children it is a pleasure to help others who are in trouble.",
  words: [{
    en: "knock... down",
    ipa: "",
    pos: "",
    zh: "撞倒……"
  }, {
    en: "set a good example",
    ipa: "",
    pos: "",
    zh: "树立好榜样"
  }],
  qtype: "choice",
  questions: [{
    stem: "Sam sees ____ fall one day.",
    options: ["a teacher", "his mother", "a girl"],
    answer: 2
  }, {
    stem: "Does Sam help a little girl stand up?",
    options: ["Yes, he does.", "No, he doesn't.", "We don't know."],
    answer: 1
  }, {
    stem: "Sam's mother finds a(n) ____ on the floor.",
    options: ["oil glass", "oil bottle", "juice bottle"],
    answer: 1
  }, {
    stem: "Sam ____ when he sees the oil bottle.",
    options: ["does nothing", "picks the bottle up", "kicks the bottle"],
    answer: 0
  }, {
    stem: "Sam's mother is ____.",
    options: ["helpful", "proud", "unfeeling(冷漠的)"],
    answer: 2
  }]
}, {
  id: 48,
  level: "提升",
  title: "Talking in his sleep",
  titleZh: "说梦话",
  text: "Mr Black always talks in his sleep. One morning, when Mr Black sits at the table, Mrs Black asks him, \"Why do you always talk in your sleep?\"\nMr Black answers, \"Because I have little chance to talk in the daytime.\"\nThe next morning, their children all go to school. Mrs Black says to her husband angrily, \"Wait a moment! Why do you scold(责骂) me in your sleep?\" \"Because I don't have the courage to do it when I'm awake,\" says Mr Black.",
  words: [{
    en: "chance",
    ipa: "/tʃɑːns/",
    pos: "n.",
    zh: "机会"
  }, {
    en: "daytime",
    ipa: "/ˈdeɪtaɪm/",
    pos: "n.",
    zh: "白天"
  }, {
    en: "courage",
    ipa: "/ˈkʌrɪdʒ/",
    pos: "n.",
    zh: "勇气"
  }, {
    en: "awake",
    ipa: "/əˈweɪk/",
    pos: "a.",
    zh: "醒着的"
  }],
  qtype: "tf",
  questions: [{
    stem: "Mr Black doesn't talk in his sleep.",
    answer: false
  }, {
    stem: "Mr Black has little chance to talk in the daytime.",
    answer: true
  }, {
    stem: "Mr Black scolds Mrs Black in his sleep.",
    answer: true
  }, {
    stem: "Mrs Black is very happy the next morning.",
    answer: false
  }, {
    stem: "Mr Black has the courage to scold Mrs Black when he is awake.",
    answer: false
  }]
}, {
  id: 49,
  level: "提升",
  title: "The sounds of the animals",
  titleZh: "动物的声音",
  text: "Two boys go to a farm. They see some ducks. They run after the ducks and copy their sounds. Quack! Quack! Quack!\nThen they see some sheep. They stand behind the sheep. They copy their sounds. Baa! Baa! Baa!\nOh, there are many cows coming. They run to the cows and copy their sounds loudly. Moo! Moo! Moo!\nThere are some pigs. Oink! Oink! Oink!\nThere are several cats as well. Meow! Meow! Meow!\nThe animals are so lovely. The boys are very happy.",
  words: [{
    en: "run after",
    ipa: "",
    pos: "",
    zh: "追逐；追赶"
  }, {
    en: "copy",
    ipa: "/ˈkɒpi/",
    pos: "v.",
    zh: "模仿"
  }, {
    en: "several",
    ipa: "/ˈsevrəl/",
    pos: "det.",
    zh: "一些；几个"
  }],
  qtype: "choice",
  questions: [{
    stem: "What sound does a cat make?",
    options: ["Baa", "Meow", "Oink"],
    answer: 1
  }, {
    stem: "What sound does a duck make?",
    options: ["Quack", "Moo", "Baa"],
    answer: 0
  }, {
    stem: "What sound does a sheep make?",
    options: ["Moo", "Oink", "Baa"],
    answer: 2
  }, {
    stem: "What sound does a pig make?",
    options: ["Meow", "Oink", "Quack"],
    answer: 1
  }, {
    stem: "What sound does a cow make?",
    options: ["Baa", "Meow", "Moo"],
    answer: 2
  }]
}, {
  id: 50,
  level: "提升",
  title: "Generations",
  titleZh: "一代又一代",
  text: "What does generation mean? Generation has two different meanings.\nFirst, generation means a group of people who are born(出生) and live around the same period(时期). They have close ages, and they share the common culture. Second, generation also means each stage in a family. For example, a grandmother, a mother, and a daughter are three generations.\nUsually, a family consists of two or three generations. How many generations are there in your family?",
  words: [{
    en: "generation",
    ipa: "/ˌdʒenəˈreɪʃn/",
    pos: "n.",
    zh: "一代人；（家族中的）一辈"
  }, {
    en: "close",
    ipa: "/kləʊs/",
    pos: "a.",
    zh: "时间上相近的"
  }, {
    en: "common",
    ipa: "/ˈkɒmən/",
    pos: "a.",
    zh: "共同的"
  }, {
    en: "stage",
    ipa: "/steɪdʒ/",
    pos: "n.",
    zh: "阶段"
  }, {
    en: "consist of",
    ipa: "",
    pos: "",
    zh: "由……组成"
  }],
  qtype: "tf",
  questions: [{
    stem: "Generation has only one meaning.",
    answer: false
  }, {
    stem: "Generation means a group of people who live together.",
    answer: false
  }, {
    stem: "Generation also means each stage in a family.",
    answer: true
  }, {
    stem: "A mother and a daughter are two generations.",
    answer: true
  }, {
    stem: "Usually, a family has only one generation.",
    answer: false
  }]
}, {
  id: 51,
  level: "提升",
  title: "How to plant flowers",
  titleZh: "怎样种花",
  text: "Tom: What are you going to do this weekend?\nMary: I am going to plant some flowers in my garden.\nTom: Flowers?\nMary: Yes, some beautiful flowers.\nTom: How do you plant flowers?\nMary: First, dig some holes in the soil. Then put some seeds in them.\nTom: That's all?\nMary: Then you have to water them and wait for them to grow.\nTom: That sounds like fun!\nMary: Come to my house on Saturday morning. We can plant flowers together.\nTom: Great!",
  words: [{
    en: "hole",
    ipa: "/həʊl/",
    pos: "n.",
    zh: "洞"
  }, {
    en: "soil",
    ipa: "/sɔɪl/",
    pos: "n.",
    zh: "土壤"
  }, {
    en: "seed",
    ipa: "/siːd/",
    pos: "n.",
    zh: "种子"
  }],
  qtype: "choice",
  questions: [{
    stem: "Mary wants to plant ____ in her garden.",
    options: ["some flowers", "some trees", "some grass"],
    answer: 0
  }, {
    stem: "Tom ____ know how to plant flowers.",
    options: ["doesn't", "does", "don't"],
    answer: 0
  }, {
    stem: "Mary digs some holes in the ____ first.",
    options: ["water", "soil", "sand"],
    answer: 1
  }, {
    stem: "Tom thinks it is ____ to plant some flowers.",
    options: ["boring", "hard", "fun"],
    answer: 2
  }, {
    stem: "Mary is going to plant some flowers with Tom this ____ morning.",
    options: ["Sunday", "Saturday", "Monday"],
    answer: 1
  }]
}, {
  id: 52,
  level: "提升",
  title: "Colours",
  titleZh: "颜色",
  text: "Colours do influence our moods. There is no doubt about it. There are many colours in our life. What colour do you like best? Maybe red, white, black, yellow or green. But what colour is easily to be seen? Do you know? Many people think red can be seen very easily. And what colour can you see best from far away? Green? Yellow? Or red?\nIt is yellow!\nWear a yellow coat or a yellow cap when you walk in the forest, because people can find you easily. Wear yellow when you walk down the street because people in the cars can see you easily. Please remember that it is safe to wear yellow.",
  words: [{
    en: "influence",
    ipa: "/ˈɪnfluəns/",
    pos: "v.",
    zh: "影响"
  }, {
    en: "doubt",
    ipa: "/daʊt/",
    pos: "n.",
    zh: "疑问"
  }, {
    en: "remember",
    ipa: "/rɪˈmembə(r)/",
    pos: "v.",
    zh: "记得"
  }],
  qtype: "tf",
  questions: [{
    stem: "Colours can't influence our moods.",
    answer: false
  }, {
    stem: "You can see red best from far away.",
    answer: false
  }, {
    stem: "If you wear a yellow coat or a yellow cap in the forest, people can find you easily.",
    answer: true
  }, {
    stem: "People in the cars can see you easily when you wear blue.",
    answer: false
  }, {
    stem: "It is safe to wear yellow.",
    answer: true
  }]
}, {
  id: 53,
  level: "提升",
  title: "Four seasons",
  titleZh: "四季",
  text: "There are four seasons in a year. They're spring, summer, autumn and winter.\nSpring is green, because the trees and grass begin to grow. Spring is the symbol of new life. If you like spring, you may love your life very much.\nSummer is red, because the sun keeps burning in the sky and people feel very hot. It often rains in summer. The rain brings enough water to plants. The plants will not flourish without water.\nAutumn is yellow, because the crops mature and the leaves turn yellow. Farmers are very happy because they have a good harvest.\nWinter is white, because it snows and the snow is white.",
  words: [{
    en: "symbol",
    ipa: "/ˈsɪmbl/",
    pos: "n.",
    zh: "象征"
  }, {
    en: "flourish",
    ipa: "/ˈflʌrɪʃ/",
    pos: "v.",
    zh: "茁壮成长"
  }, {
    en: "mature",
    ipa: "/məˈtʃʊə(r)/",
    pos: "v.",
    zh: "成熟"
  }, {
    en: "harvest",
    ipa: "/ˈhɑːvɪst/",
    pos: "n.",
    zh: "收获"
  }],
  qtype: "choice",
  questions: [{
    stem: "There are four ____ in a year.",
    options: ["months", "seasons", "weeks"],
    answer: 1
  }, {
    stem: "Spring is green, because the ____ and grass begin to grow.",
    options: ["flowers", "trees", "leaves"],
    answer: 1
  }, {
    stem: "In summer, the sun ____ burning in the sky.",
    options: ["stops", "keeps", "starts"],
    answer: 1
  }, {
    stem: "Farmers are very happy in autumn because they have a good ____.",
    options: ["harvest", "holiday", "party"],
    answer: 0
  }, {
    stem: "Winter is ____, because it snows and the snow is white.",
    options: ["white", "green", "yellow"],
    answer: 0
  }]
}, {
  id: 54,
  level: "提升",
  title: "It is not fair",
  titleZh: "这不公平",
  text: "David is a lazy man. He does not want to do anything, so nobody wants to hire him. Time passes, and he can no longer afford to live. He asks one of his friends to get him a job.\nHis friend thinks for a while and says, \"You can take care of the graveyard(墓地). There is no work easier than it.\"\nThe lazy man goes to work happily. But after a few days, he comes back. He says angrily, \"I won't do it.\"\n\"Why?\"\n\"It is not fair. All people lie except me.\"",
  words: [{
    en: "hire",
    ipa: "/ˈhaɪə(r)/",
    pos: "v.",
    zh: "雇用；聘用"
  }, {
    en: "afford",
    ipa: "/əˈfɔːd/",
    pos: "v.",
    zh: "承担得起"
  }, {
    en: "lie",
    ipa: "/laɪ/",
    pos: "v.",
    zh: "躺"
  }, {
    en: "except",
    ipa: "/ɪkˈsept/",
    pos: "prep.",
    zh: "除……之外"
  }],
  qtype: "choice",
  questions: [{
    stem: "David is a lazy man, so nobody wants to ____ him.",
    options: ["hire", "help", "teach"],
    answer: 0
  }, {
    stem: "As time passes, David has not any ____ to live.",
    options: ["time", "money", "friends"],
    answer: 1
  }, {
    stem: "David's friend suggests him working in the ____.",
    options: ["school", "graveyard", "hospital"],
    answer: 1
  }, {
    stem: "David thinks it is not ____ to work there.",
    options: ["fair", "easy", "safe"],
    answer: 0
  }, {
    stem: "David wants to ____ like those people in the graveyard.",
    options: ["work", "lie", "sleep"],
    answer: 1
  }]
}, {
  id: 55,
  level: "提升",
  title: "Giving the seedlings a hand",
  titleZh: "拔苗助长",
  text: "There is an impatient farmer. Every day he goes to the field to watch the seedlings grow. He thinks they grow too slowly. Then he has an idea. He goes to the field and pulls the seedlings up one by one. The farmer is very happy because the seedlings are taller. When the farmer goes home, he tells his son about his \"excellent\" idea. His son goes to the field and finds that all of their seedlings are dead.",
  words: [{
    en: "impatient",
    ipa: "/ɪmˈpeɪʃnt/",
    pos: "a.",
    zh: "没有耐心的"
  }, {
    en: "seedling",
    ipa: "/ˈsiːdlɪŋ/",
    pos: "n.",
    zh: "秧苗"
  }, {
    en: "excellent",
    ipa: "/ˈeksələnt/",
    pos: "a.",
    zh: "极好的"
  }, {
    en: "dead",
    ipa: "/ded/",
    pos: "a.",
    zh: "死的"
  }],
  qtype: "tf",
  questions: [{
    stem: "The farmer is very patient.",
    answer: false
  }, {
    stem: "The farmer wants the seedlings to grow faster.",
    answer: true
  }, {
    stem: "The farmer pulls the seedlings up to make them taller.",
    answer: true
  }, {
    stem: "The farmer finds that all of their seedlings are dead.",
    answer: false
  }, {
    stem: "The farmer is very clever.",
    answer: false
  }]
}, {
  id: 56,
  level: "提升",
  title: "A good boy",
  titleZh: "一个好男孩",
  text: "Mike is an English boy. He comes to China with his father and mother. He is in No. 2 Primary School. He gets up early every day. He is never late for school. He studies hard. He can speak English very well. He often helps us with English, and we often help him with Chinese. After school, he likes playing football, swimming, running and riding. He makes many friends here. We all like to play with him. On Sunday he often helps his mother clean the house, fix something or do the shopping. He likes Chinese food very much. He likes living here. He is our good friend.",
  words: [{
    en: "never",
    ipa: "/ˈnevə(r)/",
    pos: "ad.",
    zh: "从来；从来没有"
  }, {
    en: "fix",
    ipa: "/fɪks/",
    pos: "v.",
    zh: "修理"
  }, {
    en: "do the shopping",
    ipa: "",
    pos: "",
    zh: "购物"
  }],
  qtype: "tf",
  questions: [{
    stem: "Mike gets up late every day.",
    answer: false
  }, {
    stem: "Mike often helps his friends with English.",
    answer: true
  }, {
    stem: "After school, Mike likes singing and playing basketball.",
    answer: false
  }, {
    stem: "On Sunday, Mike often helps his mother clean the house.",
    answer: true
  }, {
    stem: "Mike doesn't like Chinese food.",
    answer: false
  }]
}, {
  id: 57,
  level: "提升",
  title: "The Spring Festival",
  titleZh: "春节",
  text: "The Spring Festival is the Chinese New Year. It usually comes in January or February. It's a very important festival for Chinese because the family can get together. Each year gets a name. It may be called the year of the Tiger or the year of the Rabbit instead of 2022 or 2023. When the Spring Festival comes, people clean their houses, go shopping, put up New Year's pictures and have a big dinner. They usually eat dumplings with some other delicious food. Children can wear new clothes and get lucky money from their parents. They are so happy.",
  words: [{
    en: "get together",
    ipa: "",
    pos: "",
    zh: "相聚"
  }],
  qtype: "choice",
  questions: [{
    stem: "____ is the Chinese New Year.",
    options: ["Christmas", "National Day", "The Spring Festival"],
    answer: 2
  }, {
    stem: "The Spring Festival usually comes in January or ____.",
    options: ["February", "March", "December"],
    answer: 0
  }, {
    stem: "People may call 2022 the year of the ____.",
    options: ["Pig", "Tiger", "Rabbit"],
    answer: 1
  }, {
    stem: "What do NOT people do when the Spring Festival comes?",
    options: ["Clean houses.", "Go swimming.", "Go shopping."],
    answer: 1
  }, {
    stem: "Children can get lucky money from their ____.",
    options: ["parents", "friends", "teachers"],
    answer: 0
  }]
}, {
  id: 58,
  level: "提升",
  title: "Having fun in the snow",
  titleZh: "在雪地里玩得开心",
  text: "Is it too cold to play outside during winter? People in Russia don't think so. Winter is a fun season for them. They celebrate their Sleigh Festival. At this festival, people make their own sleighs. They are beautiful and funny.\nWow, what a beautiful castle it is! Do you want to be the king of the castle? Be careful! The dragon sleigh is here. There are some other funny sleighs. One is a train. One looks like a tower. Everyone is having fun.",
  words: [{
    en: "celebrate",
    ipa: "/ˈselɪbreɪt/",
    pos: "v.",
    zh: "庆祝"
  }, {
    en: "sleigh",
    ipa: "/sleɪ/",
    pos: "n.",
    zh: "雪橇"
  }, {
    en: "castle",
    ipa: "/ˈkɑːsl/",
    pos: "n.",
    zh: "城堡"
  }, {
    en: "dragon",
    ipa: "/ˈdræɡən/",
    pos: "n.",
    zh: "龙"
  }],
  qtype: "choice",
  questions: [{
    stem: "____ is a fun season for Russians.",
    options: ["Spring", "Summer", "Winter"],
    answer: 2
  }, {
    stem: "At the Sleigh Festival, Russians make their own ____.",
    options: ["boats", "sleighs", "cars"],
    answer: 1
  }, {
    stem: "The sleighs are beautiful and ____.",
    options: ["funny", "wide", "big"],
    answer: 0
  }, {
    stem: "A ____ sleigh is not mentioned(提到) in the article.",
    options: ["train", "dragon", "plane"],
    answer: 2
  }, {
    stem: "People in ____ have fun during the Sleigh Festival.",
    options: ["Russia", "the USA", "the UK"],
    answer: 0
  }]
}, {
  id: 59,
  level: "提升",
  title: "My dreams",
  titleZh: "我的梦",
  text: "My name is Alice. I often dream at night. I often dream I can fly with birds in the sky. And I often dream I can swim with fish in the sea. I sometimes dream I can talk to animals, so I have many animal friends in my dreams. Tonight, I have an interesting dream. It's about my tenth birthday. Lots of friends come to my party, including my animal friends. Every child likes dancing with these animal friends. We are all very happy.",
  words: [{
    en: "dream",
    ipa: "/driːm/",
    pos: "v.",
    zh: "做梦"
  }, {
    en: "tonight",
    ipa: "/təˈnaɪt/",
    pos: "ad.",
    zh: "在今夜"
  }, {
    en: "including",
    ipa: "/ɪnˈkluːdɪŋ/",
    pos: "prep.",
    zh: "包括"
  }],
  qtype: "tf",
  questions: [{
    stem: "Alice often dreams at night.",
    answer: true
  }, {
    stem: "Alice often dreams she can fly with planes in the sky.",
    answer: false
  }, {
    stem: "Alice often dreams she can swim with fish in the sea.",
    answer: true
  }, {
    stem: "Alice sometimes dreams she can speak English with animals.",
    answer: false
  }, {
    stem: "In Alice's dream, no animal friends come to her tenth birthday party.",
    answer: false
  }]
}, {
  id: 60,
  level: "提升",
  title: "Three pigs",
  titleZh: "三只小猪",
  text: "There are three little pigs in the forest. Their mother wants to go shopping. She tells them to play in the mud pool. The pigs jump into the mud pool. Suddenly, a big wolf sees them. He wants to eat them. He tells them he will take them to a beautiful place. The youngest pig is very clever. He tells the wolf they will take a bath first. The wolf thinks it is better to eat clean pigs. So he has a rest under a tree and then falls asleep.\nThe pigs tie the wolf with a rope. When their mother comes back, they tell their mother the event(事件). Their mother is very happy.",
  words: [{
    en: "mud",
    ipa: "/mʌd/",
    pos: "n.",
    zh: "泥；淤泥"
  }, {
    en: "bath",
    ipa: "/bɑːθ/",
    pos: "n.",
    zh: "洗澡"
  }, {
    en: "tie",
    ipa: "/taɪ/",
    pos: "v.",
    zh: "（用线、绳等）捆，系"
  }, {
    en: "rope",
    ipa: "/rəʊp/",
    pos: "n.",
    zh: "粗绳；绳索"
  }],
  qtype: "tf",
  questions: [{
    stem: "The pigs' mother wants to go shopping.",
    answer: true
  }, {
    stem: "The pigs jump into a swimming pool.",
    answer: false
  }, {
    stem: "The wolf tells the pigs' mother he will take her to a beautiful place.",
    answer: false
  }, {
    stem: "The wolf has a rest under a tree and then falls asleep.",
    answer: true
  }, {
    stem: "The wolf runs away after the pigs' mother comes back.",
    answer: false
  }]
}, {
  id: 61,
  level: "提升",
  title: "Visiting the zoo",
  titleZh: "参观动物园",
  text: "It's sunny today. The students are visiting the zoo. They are having fun there. Look! The boys are watching tigers. There are four tigers there. Two tigers are walking around and the other two are lying on the stone. There are many monkeys in the zoo, too. They are lovely but naughty. Some monkeys are sitting in the tree. The girls are watching swans now. The swans are black or white. They are swimming on the river. They are quiet and beautiful.",
  words: [],
  qtype: "choice",
  questions: [{
    stem: "There are ____ tigers in the zoo.",
    options: ["two", "three", "four"],
    answer: 2
  }, {
    stem: "The monkeys in the zoo are ____.",
    options: ["clever and lovely", "lovely but naughty", "lovely and quiet"],
    answer: 1
  }, {
    stem: "Some monkeys are sitting ____.",
    options: ["in the tree", "on the grass", "on the stone"],
    answer: 0
  }, {
    stem: "The ____ are watching tigers; the ____ are watching swans.",
    options: ["girls; boys", "boys; girls", "boys; monkeys"],
    answer: 1
  }, {
    stem: "The swans are ____ or ____.",
    options: ["black; blue", "green; blue", "black; white"],
    answer: 2
  }]
}, {
  id: 62,
  level: "提升",
  title: "Putting a bell on the cat",
  titleZh: "给猫戴个铃铛",
  text: "Some mice live in a farmhouse. They meet together and talk about the cat in the farmhouse. \"We cannot stay here long with that cat. She eats many of us. What can we do?\" says an old mouse. A young mouse says, \"I have a good idea. We never hear her when she comes. Let's put a bell on her. Then we can hear her when she comes.\" \"That is a wonderful idea. Let's tie the bell around her neck. Then we can run away before she catches us,\" says another mouse.\nJust then the old mouse stands up and says, \"Your plan is very good, but who will do that?\" All the mice are silent.",
  words: [{
    en: "farmhouse",
    ipa: "/ˈfɑːmhaʊs/",
    pos: "n.",
    zh: "农舍"
  }, {
    en: "bell",
    ipa: "/bel/",
    pos: "n.",
    zh: "铃"
  }, {
    en: "wonderful",
    ipa: "/ˈwʌndəfl/",
    pos: "a.",
    zh: "极好的"
  }, {
    en: "silent",
    ipa: "/ˈsaɪlənt/",
    pos: "a.",
    zh: "沉默的"
  }],
  qtype: "tf",
  questions: [{
    stem: "The mice meet together and talk about a farmhouse.",
    answer: false
  }, {
    stem: "The cat isn't in the farmhouse.",
    answer: false
  }, {
    stem: "The cat eats many mice in the farmhouse.",
    answer: true
  }, {
    stem: "A young mouse suggests(建议) putting a bell on the cat.",
    answer: true
  }, {
    stem: "Many mice dare(敢) to tie the bell around the cat's neck.",
    answer: false
  }]
}, {
  id: 63,
  level: "提升",
  title: "Venice Carnival",
  titleZh: "威尼斯狂欢节",
  text: "Venice is a beautiful water city in Italy. Welcome to the Venice Carnival(狂欢节)! It is a time for music, balls and parades(游行). The carnival is held every February. It is one of the oldest and largest carnivals in the world.\nMasks are a big part of the carnival. There are many different kinds of masks. Some masks cover(遮住) people's whole faces. Others just cover their eyes. There are beautiful decorations on the masks. People also wear fancy costumes.",
  words: [{
    en: "ball",
    ipa: "/bɔːl/",
    pos: "n.",
    zh: "（大型正式的）舞会"
  }, {
    en: "mask",
    ipa: "/mɑːsk/",
    pos: "n.",
    zh: "面具"
  }, {
    en: "whole",
    ipa: "/həʊl/",
    pos: "a.",
    zh: "整个的"
  }, {
    en: "costume",
    ipa: "/ˈkɒstjuːm/",
    pos: "n.",
    zh: "（装扮用）服装"
  }],
  qtype: "choice",
  questions: [{
    stem: "Venice is a city in ____.",
    options: ["France", "China", "Italy"],
    answer: 2
  }, {
    stem: "The Venice Carnival is held every ____.",
    options: ["January", "February", "March"],
    answer: 1
  }, {
    stem: "There are many different kinds of ____ at the carnival.",
    options: ["masks", "animals", "fruits"],
    answer: 0
  }, {
    stem: "There are beautiful ____ on the masks.",
    options: ["flowers", "kites", "decorations"],
    answer: 2
  }, {
    stem: "People in the carnival also wear fancy ____.",
    options: ["costumes", "glasses", "hats"],
    answer: 0
  }]
}, {
  id: 64,
  level: "提升",
  title: "A greedy cat",
  titleZh: "一只贪婪的猫",
  text: "A greedy cat stands on a small bridge. There is a big fish in his mouth. When he looks down, he sees another cat in the water. The cat in the water also has a big fish in his mouth.\n\"I want to get his fish. Then I will have two,\" the greedy cat thinks.\nSo he jumps into the water but finds nothing. And what's worse, he loses his own fish.",
  words: [{
    en: "greedy",
    ipa: "/ˈɡriːdi/",
    pos: "a.",
    zh: "贪婪的"
  }, {
    en: "what's worse",
    ipa: "",
    pos: "",
    zh: "更糟糕的是"
  }],
  qtype: "tf",
  questions: [{
    stem: "The greedy cat stands by the river.",
    answer: false
  }, {
    stem: "The greedy cat has a small fish.",
    answer: false
  }, {
    stem: "The greedy cat wants to get two fish.",
    answer: true
  }, {
    stem: "In fact, the cat in the water is the greedy cat himself.",
    answer: true
  }, {
    stem: "The greedy cat has two fish at last.",
    answer: false
  }]
}, {
  id: 65,
  level: "提升",
  title: "The lion and the mouse",
  titleZh: "狮子和老鼠",
  text: "A lion is awakened by a mouse running over his face. Rising to his feet angrily, the lion catches the mouse and is about to kill him. The mouse says, \"If you do not kill me, I would be sure to repay your kindness.\" The lion laughs but lets him go.\nSoon after that, the lion falls into a trap made by a hunter. The mouse knows that and comes to save his life. \"You don't believe I am able to help you. But now you can be sure that it is possible for a small mouse to help a big lion,\" the mouse says.",
  words: [{
    en: "awaken",
    ipa: "/əˈweɪkən/",
    pos: "v.",
    zh: "（使）醒来"
  }, {
    en: "kill",
    ipa: "/kɪl/",
    pos: "v.",
    zh: "杀死"
  }, {
    en: "repay",
    ipa: "/rɪˈpeɪ/",
    pos: "v.",
    zh: "报答"
  }, {
    en: "trap",
    ipa: "/træp/",
    pos: "n.",
    zh: "陷阱"
  }, {
    en: "hunter",
    ipa: "/ˈhʌntə(r)/",
    pos: "n.",
    zh: "猎人"
  }],
  qtype: "choice",
  questions: [{
    stem: "A lion catches a ____ and is about to kill him.",
    options: ["mouse", "rabbit", "fox"],
    answer: 0
  }, {
    stem: "The lion laughs but lets the mouse ____.",
    options: ["stay", "go", "run"],
    answer: 1
  }, {
    stem: "The ____ falls into a trap made by a hunter.",
    options: ["mouse", "tiger", "lion"],
    answer: 2
  }, {
    stem: "The ____ comes to save the lion's life.",
    options: ["hunter", "mouse", "tiger"],
    answer: 1
  }, {
    stem: "It is ____ for a small mouse to help a big lion.",
    options: ["difficult", "possible", "funny"],
    answer: 1
  }]
}, {
  id: 66,
  level: "提升",
  title: "The goose with gold eggs",
  titleZh: "生金蛋的鹅",
  text: "There is a farmer in a small town. He works hard on his farm.\nOne morning he goes to his goose's nest, and sees a gold egg there. Every morning the same thing happens, and soon he becomes rich by selling the eggs.\nThe farmer becomes greedier and greedier. He wants all the gold eggs at once, so he kills the goose. But when he looks inside the goose, he finds nothing in its body.",
  words: [{
    en: "nest",
    ipa: "/nest/",
    pos: "n.",
    zh: "窝"
  }, {
    en: "rich",
    ipa: "/rɪtʃ/",
    pos: "a.",
    zh: "富有的"
  }, {
    en: "inside",
    ipa: "/ɪnˈsaɪd/",
    pos: "prep.",
    zh: "在……里"
  }],
  qtype: "choice",
  questions: [{
    stem: "The farmer lives in a small ____.",
    options: ["city", "town", "village"],
    answer: 1
  }, {
    stem: "There is a ____ egg in the goose's nest.",
    options: ["yellow", "white", "gold"],
    answer: 2
  }, {
    stem: "Soon the farmer becomes rich by ____.",
    options: ["selling the eggs", "selling the goose", "working hard"],
    answer: 0
  }, {
    stem: "The farmer becomes ____ and he wants all the gold eggs.",
    options: ["greedier", "cleverer", "happier"],
    answer: 0
  }, {
    stem: "The farmer finds ____ inside the goose.",
    options: ["eggs", "nothing", "gold"],
    answer: 1
  }]
}, {
  id: 67,
  level: "提升",
  title: "Does counting sheep help you sleep?",
  titleZh: "数羊能帮你睡着吗？",
  text: "It is time to go to bed. But you cannot fall asleep. \"One sheep, two sheep...\" You start to count sheep. But does it really work?\nScientists do some research. Counting sheep may not be a very good way to fall asleep. Some people try very hard to count. They think about the numbers too much that it is hard for them to sleep.\nInstead, you can try taking a bath before sleep. It can help to fall asleep. You can also think about a quiet beach or a short walk in the woods. Thinking about these things makes you feel relaxed. Relaxing helps you fall asleep easily.",
  words: [{
    en: "count",
    ipa: "/kaʊnt/",
    pos: "v.",
    zh: "数数"
  }, {
    en: "research",
    ipa: "/rɪˈsɜːtʃ/",
    pos: "n.",
    zh: "研究"
  }, {
    en: "instead",
    ipa: "/ɪnˈsted/",
    pos: "ad.",
    zh: "相反"
  }, {
    en: "relaxed",
    ipa: "/rɪˈlækst/",
    pos: "a.",
    zh: "放松的"
  }],
  qtype: "tf",
  questions: [{
    stem: "Counting sheep is a very good way to fall asleep.",
    answer: false
  }, {
    stem: "Some people think about the numbers too much that it is easy to sleep.",
    answer: false
  }, {
    stem: "Taking a bath before sleep is a good way to fall asleep.",
    answer: true
  }, {
    stem: "Thinking about a quiet beach can help you fall asleep.",
    answer: true
  }, {
    stem: "Counting sheep can make you feel relaxed.",
    answer: false
  }]
}, {
  id: 68,
  level: "提升",
  title: "I'm a carrot",
  titleZh: "我是一根胡萝卜",
  text: "I live in your garden. I grow from a small seed. I have green leaves. You can see my leaves easily, but you can't see the best part of me. My best part is in the soil.\nDig up my best part and look at it. It looks like a long orange finger. People can eat my best part. I am delicious. I am a healthy vegetable.\nDo you know me? I am a carrot. Carrots aren't just great for humans, and we can make a great treat(款待) for your pets, too! Rabbits also like to eat me very much.",
  words: [],
  qtype: "choice",
  questions: [{
    stem: "We can see this vegetable's ____ easily.",
    options: ["seeds", "leaves", "flowers"],
    answer: 1
  }, {
    stem: "What colour is this vegetable's best part?",
    options: ["Green.", "Red.", "Orange."],
    answer: 2
  }, {
    stem: "The underlined phrase \"Dig up\" means \"____\" in Chinese.",
    options: ["种植", "挖出", "埋入"],
    answer: 1
  }, {
    stem: "People eat this vegetable because it is ____.",
    options: ["healthy", "beautiful", "cheap"],
    answer: 0
  }, {
    stem: "The passage mentions(提到) rabbits because ____.",
    options: ["the writer likes rabbits", "rabbits are very cute", "rabbits like to eat carrots"],
    answer: 2
  }]
}, {
  id: 69,
  level: "提升",
  title: "The Prince and Cinderella get married",
  titleZh: "王子和灰姑娘结婚了",
  text: "Stepmother locks Cinderella in her room, but Cinderella gets out successfully. She comes to the top of the stairs and is asked to try on the glass shoe.\nCinderella slips her foot into the glass shoe. It fits perfectly.\nMean Stepmother and her spoiled daughters are very angry when Cinderella and the Grand Duke go back to the palace together.\nThe Prince is very happy to see Cinderella again.\nSoon they get married.",
  words: [{
    en: "successfully",
    ipa: "/səkˈsesfəli/",
    pos: "ad.",
    zh: "成功地"
  }, {
    en: "perfectly",
    ipa: "/ˈpɜːfɪktli/",
    pos: "ad.",
    zh: "完美地"
  }, {
    en: "mean",
    ipa: "/miːn/",
    pos: "a.",
    zh: "刻薄的"
  }, {
    en: "spoiled",
    ipa: "/spɔɪld/",
    pos: "a.",
    zh: "宠坏的"
  }],
  qtype: "tf",
  questions: [{
    stem: "Cinderella is locked in her room by her stepmother.",
    answer: true
  }, {
    stem: "Cinderella gets out of her room successfully.",
    answer: true
  }, {
    stem: "Cinderella tries on the glass shoe, but it doesn't fit.",
    answer: false
  }, {
    stem: "Stepmother and her daughters are very angry at last.",
    answer: true
  }, {
    stem: "The Prince and Cinderella get married soon.",
    answer: true
  }]
}, {
  id: 70,
  level: "提升",
  title: "A giant pumpkin",
  titleZh: "一个巨型南瓜",
  text: "Do you remember the giant country in the movie The BFG(《圆梦巨人》)? Only the giants can grow giant vegetables. But now humans can do that, too.\nCindy Tobeck is a teacher in a primary school in the United States. She plants a giant pumpkin. The pumpkin weighs 866 kg! It is much bigger than a cow. How can her pumpkin grow so big? Tobeck says the secret is using the right seed. \"I plant it in my greenhouse in April. It grows very well. I give it a nickname 'Orange Crush',\" she says.",
  words: [{
    en: "giant",
    ipa: "/ˈdʒaɪənt/",
    pos: "a.",
    zh: "巨大的"
  }, {
    en: "secret",
    ipa: "/ˈsiːkrət/",
    pos: "n.",
    zh: "秘密"
  }, {
    en: "greenhouse",
    ipa: "/ˈɡriːnhaʊs/",
    pos: "n.",
    zh: "温室"
  }, {
    en: "nickname",
    ipa: "/ˈnɪkneɪm/",
    pos: "n.",
    zh: "绰号"
  }],
  qtype: "tf",
  questions: [{
    stem: "Cindy Tobeck is a teacher in the USA.",
    answer: true
  }, {
    stem: "Cindy Tobeck's pumpkin weighs 86 kg.",
    answer: false
  }, {
    stem: "The pumpkin is smaller than a cow.",
    answer: false
  }, {
    stem: "The secret of growing the big pumpkin is using the right seed.",
    answer: true
  }, {
    stem: "The pumpkin's nickname is \"Orange Crush\".",
    answer: true
  }]
}, {
  id: 71,
  level: "提升",
  title: "The weather in different cities",
  titleZh: "不同城市的天气",
  text: "( Four students meet in the park. They're playing a game about the weather in different cities. )\nTom: It's cloudy in Beijing. I can play football with my friends.\nJim: It's sunny in Hainan. My family are going to swim.\nPolly: It's rainy in Qingdao. I have to stay at home and watch TV.\nLili: It's windy in Shanghai. It's a good time to fly kites.",
  words: [{
    en: "cloudy",
    ipa: "/ˈklaʊdi/",
    pos: "a.",
    zh: "多云的"
  }, {
    en: "rainy",
    ipa: "/ˈreɪni/",
    pos: "a.",
    zh: "多雨的"
  }, {
    en: "windy",
    ipa: "/ˈwɪndi/",
    pos: "a.",
    zh: "多风的"
  }],
  qtype: "choice",
  questions: [{
    stem: "Jim's family are going to ____.",
    options: ["play football", "swim", "stay at home"],
    answer: 1
  }, {
    stem: "What's the weather like in Qingdao?",
    options: ["It's sunny.", "It's rainy.", "It's windy."],
    answer: 1
  }, {
    stem: "What can Lili do on a windy day?",
    options: ["She can swim.", "She can watch TV.", "She can fly kites."],
    answer: 2
  }, {
    stem: "Tom can play ____ on a cloudy day.",
    options: ["football", "basketball", "kites"],
    answer: 0
  }, {
    stem: "Polly has to stay at home on a ____ day.",
    options: ["sunny", "rainy", "windy"],
    answer: 1
  }, {
    stem: "It's cloudy in Beijing and it's ____ in Shanghai.",
    options: ["rainy", "cloudy", "windy"],
    answer: 2
  }]
}, {
  id: 72,
  level: "提升",
  title: "How lucky the man is!",
  titleZh: "这个人真幸运啊！",
  text: "A young man comes to a forest. He's walking along the edge of the forest. On his right there is a river. On his left there is a forest. Suddenly, he finds two green eyes watching him from the trees. A wolf is getting ready to jump on him.\nWhat should he do? He must jump into the river. But in the river there is a crocodile. Its mouth is very big. The young man closes his eyes. And he hears the wolf jump, but nothing happens to him. Then he opens his eyes and finds the wolf is in the mouth of the crocodile.",
  words: [{
    en: "edge",
    ipa: "/edʒ/",
    pos: "n.",
    zh: "边缘"
  }, {
    en: "crocodile",
    ipa: "/ˈkrɒkədaɪl/",
    pos: "n.",
    zh: "鳄鱼"
  }],
  qtype: "tf",
  questions: [{
    stem: "A young man comes to a park.",
    answer: false
  }, {
    stem: "A young man is walking along the edge of a hill.",
    answer: false
  }, {
    stem: "There is a river on the right of the young man.",
    answer: true
  }, {
    stem: "The wolf is watching the man from the trees.",
    answer: true
  }, {
    stem: "The man jumps into the mouth of the crocodile.",
    answer: false
  }]
}, {
  id: 73,
  level: "提升",
  title: "A cat is fishing",
  titleZh: "一只猫正在钓鱼",
  text: "A cat goes to a river every day. He wants to go fishing, but he can't catch any fish.\nOne day, he goes to the river as usual(像往常一样). Suddenly, a fish comes. The cat catches the fish. He jumps up and down happily. He forgets to put the fish in the bucket. He dances and sings. He shouts, \"I have a fish. I have a fish.\" All his friends come to see him.\n\"Where is your fish? Let's have a look,\" say his friends.\n\"It's near the bank,\" answers the cat. They can't find the fish. When the cat dances and sings, the fish jumps back into the river.",
  words: [{
    en: "forget",
    ipa: "/fəˈɡet/",
    pos: "v.",
    zh: "忘记"
  }, {
    en: "bucket",
    ipa: "/ˈbʌkɪt/",
    pos: "n.",
    zh: "桶"
  }],
  qtype: "choice",
  questions: [{
    stem: "The cat goes to the river to ____.",
    options: ["catch fish", "drink water", "wash hands"],
    answer: 0
  }, {
    stem: "The cat is very ____ when he catches a fish.",
    options: ["happy", "sad", "upset"],
    answer: 0
  }, {
    stem: "The cat forgets to put the fish in the ____.",
    options: ["basket", "bucket", "bag"],
    answer: 1
  }, {
    stem: "The cat's friends come to see the fish but they see ____.",
    options: ["a dead fish", "a part of the fish", "nothing"],
    answer: 2
  }, {
    stem: "The fish jumps back into the ____.",
    options: ["river", "sea", "bucket"],
    answer: 0
  }]
}, {
  id: 74,
  level: "提升",
  title: "Father's Day",
  titleZh: "父亲节",
  text: "The third Sunday of June is Father's Day. On that day, wherever you are, you should express your thanks to your father. If you live with your father, you should buy a gift or cook for your father or spend a day with him. Talking with your father will make him very happy. If you work in other places, you should give a call to your father or send a gift to him.\nMany fathers don't like to express their love to their children. And they don't know how to say. So we should express our love to them. And remember to say \"Happy Father's Day!\" to your father.",
  words: [{
    en: "wherever",
    ipa: "/weərˈevə(r)/",
    pos: "ad.",
    zh: "在任何地方"
  }, {
    en: "express",
    ipa: "/ɪkˈspres/",
    pos: "v.",
    zh: "表达"
  }],
  qtype: "choice",
  questions: [{
    stem: "Father's Day is on the ____ Sunday of June.",
    options: ["second", "third", "fourth"],
    answer: 1
  }, {
    stem: "Talking with your father will make him ____.",
    options: ["angry", "happy", "sad"],
    answer: 1
  }, {
    stem: "If you live with your father, you should ____ for him.",
    options: ["buy a gift", "cook", "A and B"],
    answer: 2
  }, {
    stem: "If working in other places, you should give a ____ to your father.",
    options: ["flower", "call", "bear"],
    answer: 1
  }, {
    stem: "We should ____ our love to our fathers.",
    options: ["express", "write", "send"],
    answer: 0
  }]
}, {
  id: 75,
  level: "提升",
  title: "What's the matter?",
  titleZh: "怎么了？",
  text: "Mrs Black: Get up, David. It's time for breakfast.\nDavid: I can't go to school today, Mum.\nMrs Black: What's the matter?\nDavid: I have a headache and a cough.\nMrs Black: Oh, dear. You have a cold. I will call Miss Li after breakfast.\n( After breakfast )\nMrs Black: Hello! May I speak to Miss Li?\nMiss Li: This is Miss Li speaking.\nMrs Black: This is David's mother speaking. David has a cold today. He can't go to school. What lessons do you have today?\nMiss Li: Let me see. It's Tuesday today. We have Chinese, English, science and art.\nMrs Black: Thank you, Miss Li.",
  words: [],
  qtype: "tf",
  questions: [{
    stem: "It's in the afternoon now.",
    answer: false
  }, {
    stem: "David has a cold.",
    answer: true
  }, {
    stem: "David calls Miss Li after breakfast.",
    answer: false
  }, {
    stem: "Today is Tuesday.",
    answer: true
  }, {
    stem: "David has six lessons today.",
    answer: false
  }]
}, {
  id: 76,
  level: "提升",
  title: "I love the village",
  titleZh: "我喜欢乡村",
  text: "Hello, I'm Jenny. I live in a big city with my parents. But my grandparents are in a village.\nMy mother likes the city. In the city, there are tall buildings and big supermarkets. She can buy many kinds of things and do many kinds of things.\nBut I don't like city life.\nThe village is so beautiful. The sky is very blue. The air is so fresh. The river is clean and I can swim in it. I can do morning exercises with my grandparents in the yard. I love the village!",
  words: [{
    en: "do morning exercises",
    ipa: "",
    pos: "",
    zh: "做早操"
  }],
  qtype: "tf",
  questions: [{
    stem: "Jenny lives in a big city.",
    answer: true
  }, {
    stem: "Jenny's mother doesn't like the city.",
    answer: false
  }, {
    stem: "The air is very fresh in the village.",
    answer: true
  }, {
    stem: "Jenny's grandparents can do morning exercises.",
    answer: true
  }, {
    stem: "Jenny likes doing morning exercises with her grandparents.",
    answer: true
  }]
}, {
  id: 77,
  level: "提升",
  title: "A toy show",
  titleZh: "一场玩具展",
  text: "It's Children's Day today. Every student is happy. They bring their toys to the classroom and have a toy show.\nThere is a small toy car on the desk. It can move very fast. It's Peter's favourite toy. Lily has a lovely doll. It is near a ball. The doll has golden hair and blue eyes. It wears a dress. Look at the plane on the desk. Mike says it can fly. There is a man in it. And there is a boat on the desk. It is not big, but it's new. Zhou Jie likes it best.\nThere are so many toys. They are all nice. The students play with them happily.",
  words: [{
    en: "show",
    ipa: "/ʃəʊ/",
    pos: "n.",
    zh: "展览"
  }],
  qtype: "choice",
  questions: [{
    stem: "Today is ____.",
    options: ["Children's Day", "Teachers' Day", "Father's Day"],
    answer: 0
  }, {
    stem: "The doll's eyes are ____.",
    options: ["golden", "brown", "blue"],
    answer: 2
  }, {
    stem: "The plane is on the ____.",
    options: ["desk", "chair", "shelf"],
    answer: 0
  }, {
    stem: "Zhou Jie's favourite toy is a ____.",
    options: ["plane", "doll", "boat"],
    answer: 2
  }, {
    stem: "Is the boat new?",
    options: ["Yes, it is.", "No, it isn't.", "We don't know."],
    answer: 0
  }]
}, {
  id: 78,
  level: "提升",
  title: "Buying a ticket",
  titleZh: "买票",
  text: "Wang Bin is a football fan. There is a football match between the Red team and the Blue team. He wants to watch it. He comes to the box office and gives the clerk 50 yuan. The clerk says, \"Please give me another 50 yuan. The price of a ticket is 100 yuan.\" \"Why?\" asks Wang Bin, \"I just watch the Red team. I don't want to watch the other team at all. Do you want me to buy a ticket for them? No, no, no...\"",
  words: [{
    en: "price",
    ipa: "/praɪs/",
    pos: "n.",
    zh: "价格"
  }],
  qtype: "choice",
  questions: [{
    stem: "Does Wang Bin like football very much?",
    options: ["Yes, he does.", "No, he doesn't.", "We don't know."],
    answer: 0
  }, {
    stem: "There is a match between the ____ team and the ____ team.",
    options: ["Red; Green", "Green; Blue", "Red; Blue"],
    answer: 2
  }, {
    stem: "The word \"clerk\" in the passage means \"____\" in Chinese.",
    options: ["商人", "老板", "售票员"],
    answer: 2
  }, {
    stem: "The price of the ticket is ____ yuan.",
    options: ["50", "100", "150"],
    answer: 1
  }, {
    stem: "The underlined word \"them\" means the players of ____.",
    options: ["the Blue team", "the Orange team", "the Red team"],
    answer: 0
  }]
}, {
  id: 79,
  level: "提升",
  title: "A new kind of fruit",
  titleZh: "一种新水果",
  text: "Jill and Kate are going hiking with their classmates tomorrow. They want to buy some fruits in the supermarket. Jill likes oranges and Kate likes apples. When they get to the supermarket, they can't find any oranges. And the apples are too green. \"What are we going to buy now?\" asks Kate. \"Hey, what's that big and round fruit over there?\" asks Jill. \"I don't know. Let's ask the salesgirl,\" says Kate. \"What do you call this?\" \"Grapefruit,\" answers the salesgirl. \"Why don't we buy one?\" asks Jill. \"OK. Let's go hiking and eat a new kind of fruit. We're going to have lots of fun!\" says Kate.",
  words: [{
    en: "green",
    ipa: "/ɡriːn/",
    pos: "a.",
    zh: "青的，未成熟的"
  }, {
    en: "salesgirl",
    ipa: "/ˈseɪlzɡɜːl/",
    pos: "n.",
    zh: "女售货员"
  }, {
    en: "grapefruit",
    ipa: "/ˈɡreɪpfruːt/",
    pos: "n.",
    zh: "葡萄柚"
  }],
  qtype: "tf",
  questions: [{
    stem: "Kate is going hiking this afternoon.",
    answer: false
  }, {
    stem: "Jill likes apples and Kate likes oranges.",
    answer: false
  }, {
    stem: "Jill and Kate don't buy apples because they are too green.",
    answer: true
  }, {
    stem: "The grapefruit is small and round.",
    answer: false
  }, {
    stem: "Jill and Kate are going to eat a new kind of fruit tomorrow.",
    answer: true
  }]
}, {
  id: 80,
  level: "提升",
  title: "A model park",
  titleZh: "一个模型公园",
  text: "Splendid China(锦绣中华) is a very big model park. It's in Shenzhen. There are many models of the places of interest(景点) in China. We can see the Great Wall, Terra Cotta Warriors and the Palace Museum(故宫博物院) there. But they are all very small. In the park, we can also see old trees, rivers and hills. We can visit our beautiful country in one day. Can you go with me? I will go to the park this winter holiday.",
  words: [{
    en: "model",
    ipa: "/ˈmɒdl/",
    pos: "n.",
    zh: "模型"
  }, {
    en: "Terra Cotta Warriors",
    ipa: "",
    pos: "",
    zh: "兵马俑"
  }],
  qtype: "choice",
  questions: [{
    stem: "Splendid China is a ____ park.",
    options: ["nature", "theme", "model"],
    answer: 2
  }, {
    stem: "Where is Splendid China?",
    options: ["In Shenzhen.", "In Beijing.", "In Guangzhou."],
    answer: 0
  }, {
    stem: "What can people see in Splendid China?",
    options: ["Models of famous cities.", "Models of the places of interest in China.", "Models of famous countries."],
    answer: 1
  }, {
    stem: "The Great Wall and the Palace Museum are ____ in Splendid China.",
    options: ["old", "small", "big"],
    answer: 1
  }, {
    stem: "Are there old trees, rivers and hills in Splendid China?",
    options: ["Yes, there are.", "No, there aren't.", "We don't know."],
    answer: 0
  }]
}];
var RD_LEVEL_LABEL = {
  "基础": "基础篇",
  "提升": "提升篇",
  "实战": "实战篇"
};

// 当前这一篇的作答进度（不进存档，刷新就从头读，反正只有几题）
// tries 记这一题已经错了几个选项：第 1 次错给"再想想"，第 2 次错才揭晓答案
var RD_MAX_TRIES = 2;
var rd = {
  idx: -1,
  qi: 0,
  picked: -1,
  tries: 0,
  wrongPicks: [],
  locked: false,
  correct: 0,
  finished: false
};
function resetRdQuestion() {
  rd.picked = -1;
  rd.tries = 0;
  rd.wrongPicks = [];
  rd.locked = false;
}
function readingDone() {
  return state.readDone && typeof state.readDone === "object" ? state.readDone : {};
}
function readingDoneCount() {
  var done = readingDone();
  var n = 0;
  for (var i = 0; i < READING.length; i += 1) {
    if (done[READING[i].id]) n += 1;
  }
  return n;
}
function nextPassageIndex() {
  var done = readingDone();
  var redo = state.readRedo || {};
  var i;
  // 先补"答错过"的篇目：同一篇里错过的题，比新开一篇更该先读；
  // 从当前篇之后开始轮，避免同一篇没全对就永远卡在这一篇
  for (i = 0; i < READING.length; i += 1) {
    var j = (rd.idx + 1 + i + READING.length) % READING.length;
    if (redo[READING[j].id] !== undefined) return j;
  }
  for (i = 0; i < READING.length; i += 1) {
    if (!done[READING[i].id]) return i;
  }
  // 全部读过了就从当前这篇往后轮
  return (rd.idx + 1) % READING.length;
}
function newPassage() {
  rd.idx = nextPassageIndex();
  rd.qi = 0;
  resetRdQuestion();
  rd.correct = 0;
  rd.finished = false;
  renderReading();
}
// 篇目多了以后光靠"下一篇"翻不过来，给一个下拉直接挑
function renderRdPick() {
  var sel = document.getElementById("rdPick");
  if (!sel) return;
  var done = readingDone();
  var html = "";
  for (var i = 0; i < READING.length; i += 1) {
    var p = READING[i];
    html += "<option value=\"" + i + "\">" + (done[p.id] ? "✓ " : "") + p.id + ". " + esc(p.title) + "</option>";
  }
  sel.innerHTML = html;
  sel.value = String(rd.idx);
}
function jumpPassage(i) {
  if (isNaN(i) || i < 0 || i >= READING.length) return;
  rd.idx = i;
  rd.qi = 0;
  resetRdQuestion();
  rd.correct = 0;
  rd.finished = false;
  renderReading();
}
function rdQuestion(p) {
  return p.questions[rd.qi];
}
// 把短文按行拆开渲染，段与段之间留白
function renderReading() {
  var p = READING[rd.idx];
  if (!p) {
    newPassage();
    return;
  }
  var bar = document.getElementById("modeBar");
  bar.querySelectorAll("button").forEach(function (b) {
    b.classList.toggle("active", b.getAttribute("data-mode") === "reading");
  });
  bar.classList.toggle("gone", !!state.taskMode);
  document.getElementById("creatureRow").hidden = true;
  document.getElementById("slots").hidden = true;
  document.getElementById("letters").hidden = true;
  document.getElementById("toolsRow").hidden = true;
  document.getElementById("hintbox").hidden = true;
  document.getElementById("recognizeBox").hidden = true;
  var body = document.getElementById("readingBody");
  body.hidden = false;
  document.getElementById("rdLevel").textContent = RD_LEVEL_LABEL[p.level] || p.level;
  document.getElementById("rdCount").textContent = "第 " + readingDoneCount() + " / " + READING.length + " 篇已读";
  renderRdPick();
  document.getElementById("rdTitle").textContent = p.title;
  document.getElementById("rdTitleZh").textContent = p.titleZh;
  document.getElementById("prompt").textContent = "📖 阅读闯关 · 答对 " + p.questions.length + " 道题就通关";
  // 短文
  var paper = document.getElementById("rdPaper");
  paper.innerHTML = "";
  var lines = p.text.split("\n");
  for (var i = 0; i < lines.length; i += 1) {
    var t = lines[i].replace(/^\s+|\s+$/g, "");
    if (!t) continue;
    var el = document.createElement("p");
    el.className = "rd-line";
    el.textContent = t;
    paper.appendChild(el);
  }
  // 词汇速记
  var wbox = document.getElementById("rdWords");
  wbox.innerHTML = "";
  if (p.words && p.words.length) {
    for (var k = 0; k < p.words.length; k += 1) {
      var w = p.words[k];
      var chip = document.createElement("span");
      chip.className = "rd-word";
      var html = "<b>" + esc(w.en) + "</b>";
      if (w.ipa) html += " <i>" + esc(w.ipa) + "</i>";
      if (w.pos) html += " <em>" + esc(w.pos) + "</em>";
      if (w.zh) html += " " + esc(w.zh);
      chip.innerHTML = html;
      wbox.appendChild(chip);
    }
    wbox.hidden = false;
  } else {
    wbox.hidden = true;
  }
  // 星星与连击要跟着走
  document.getElementById("starCount").textContent = state.stars;
  document.getElementById("comboCount").textContent = state.combo;
  document.getElementById("comboPill").classList.toggle("hot", state.combo >= 3);
  // 右上角显示的还是"今天的目标进度"（阅读也算进去），篇目进度看 rdCount
  renderDailyPill("reading");
  document.getElementById("dailyPill").classList.remove("off");
  document.getElementById("dailyPill").title = "已读完的篇数";
  renderReadingQuiz();
  renderAlbum();
  renderRewards();
}
function renderReadingQuiz() {
  var p = READING[rd.idx];
  var quiz = document.getElementById("rdQuiz");
  var result = document.getElementById("rdResult");
  if (rd.finished) {
    quiz.hidden = true;
    result.hidden = false;
    renderReadingResult();
    return;
  }
  quiz.hidden = false;
  result.hidden = true;
  var q = rdQuestion(p);
  document.getElementById("rdQnum").textContent = "第 " + (rd.qi + 1) + " 题 / 共 " + p.questions.length + " 题";
  document.getElementById("rdStem").textContent = q.stem;
  var box = document.getElementById("rdOpts");
  box.innerHTML = "";
  document.getElementById("rdFb").textContent = "";
  document.getElementById("rdFb").className = "rd-fb";
  if (p.qtype === "tf") {
    var labels = ["✓ 对（T）", "✗ 错（F）"];
    for (var i = 0; i < 2; i += 1) {
      var b = document.createElement("button");
      b.className = "rd-opt rd-tf";
      b.textContent = labels[i];
      b.setAttribute("data-i", String(i));
      box.appendChild(b);
    }
  } else {
    for (var j = 0; j < q.options.length; j += 1) {
      var bt = document.createElement("button");
      bt.className = "rd-opt";
      bt.textContent = String.fromCharCode(65 + j) + ". " + q.options[j];
      bt.setAttribute("data-i", String(j));
      box.appendChild(bt);
    }
  }
  // 已作答时把状态标回去（防止渲染被别处触发后丢失）
  markReadingAnswer();
}
function markReadingAnswer() {
  var p = READING[rd.idx];
  var q = rdQuestion(p);
  var rightIdx = p.qtype === "tf" ? (q.answer ? 0 : 1) : q.answer;
  var opts = document.getElementById("rdOpts").querySelectorAll(".rd-opt");
  for (var i = 0; i < opts.length; i += 1) {
    var idx = parseInt(opts[i].getAttribute("data-i"), 10);
    // 选错过的选项划掉并锁住，防止反复点同一个错项
    if (rd.wrongPicks.indexOf(idx) >= 0) {
      opts[i].classList.add("wrong");
      opts[i].disabled = true;
    }
    // 只有彻底结算（答对 / 用掉"再想想"）才揭晓正确答案
    if (rd.locked) {
      opts[i].disabled = true;
      if (idx === rightIdx) opts[i].classList.add("right");
    }
  }
}
function rdIsRight(pick) {
  var p = READING[rd.idx];
  var q = rdQuestion(p);
  if (p.qtype === "tf") {
    var chosenTrue = pick === 0;
    return chosenTrue === !!q.answer;
  }
  return pick === q.answer;
}
function answerReading(pick) {
  if (rd.finished || rd.locked) return;
  var p = READING[rd.idx];
  var q = rdQuestion(p);
  var right = rdIsRight(pick);
  var fb = document.getElementById("rdFb");
  if (right) {
    rd.picked = pick;
    rd.locked = true;
    rd.correct += 1;
    state.combo += 1;
    if (state.combo > state.bestCombo) state.bestCombo = state.combo;
    var base = SCORE.base || 2;
    // 第一次就选对：要读完短文才能答，比拼一个词重，所以单价给到 base + 2（默认 4 星）；
    // 用到"再想想"才选对只给 1 星
    var retry = rd.tries > 0;
    /* 只有首读发星。79 篇 393 题一次性就能产 2400+ 星，比换装全目录的 1980 还多 ——
       货币被阅读模块一次性买空，换装的价格梯度直接失效。
       重读保留对错反馈和「读完/全对」的进度，但不再产出星星。
       判重用 readPaid（给过星）而不是 readDone（读完），否则「答一题就退出」可以反复领星。 */
    if (!state.readPaid) state.readPaid = {};
    /* readDone 也当作已付费：老存档没有 readPaid，不能让他把 79 篇按「首读」再领一遍 */
    var reRead = !!(state.readPaid[p.id] || (state.readDone && state.readDone[p.id]));
    var gain = reRead ? 0 : (retry ? 1 : base + 2 + (SCORE.comboBonus && state.combo >= 3 ? 1 : 0));
    if (!reRead) state.readPaid[p.id] = true;
    state.stars += gain;
    state.totalEarned += gain;
    // 阅读接进今日目标：答对一题算一题当量，通关再补 2 当量（见 finishPassage）
    var goalHit = false;
    if (!retry) {
      state.dailyRead += 1;
      if (SCORE.dailyReading !== false) goalHit = bumpDaily(1);
    }
    if (reRead) {
      fb.textContent = "✅ 答对了！重读不再发星 —— 星星留给新篇目，这篇的目标是把题全答对。";
    } else if (retry) {
      fb.textContent = "✅ 第二次选对了！＋" + gain + " ⭐　一次答对能拿 " + (base + 2) + " ⭐，下次先圈出题干里的关键词。";
    } else {
      fb.textContent = "✅ 答对了！+" + gain + " ⭐" + (state.combo >= 3 ? "　连击 " + state.combo : "");
    }
    fb.className = "rd-fb ok";
    touchStreak();
    sfx(state.combo >= 3 && !retry ? "combo" : "ok");
    if (goalHit) setTimeout(showDailyDone, 900);
  } else {
    rd.tries += 1;
    rd.wrongPicks.push(pick);
    state.combo = 0;
    if (rd.tries < RD_MAX_TRIES) {
      // 第一次错：不揭答案，只把这个错项划掉，让孩子回短文里再找一次
      rd.picked = -1;
      fb.textContent = "🤔 再想想，这个不对。回到短文里找一找题干的关键词，再选一次。";
      fb.className = "rd-fb no";
    } else {
      rd.locked = true;
      rd.picked = pick;
      var truth = p.qtype === "tf" ? (q.answer ? "对（T）" : "错（F）") : String.fromCharCode(65 + q.answer) + ".";
      fb.textContent = "❌ 这次还是不对，正确答案是 " + truth + "。把这篇再读一遍，答案就在里面。";
      fb.className = "rd-fb no";
    }
    sfx("no");
  }
  markReadingAnswer();
  document.getElementById("starCount").textContent = state.stars;
  document.getElementById("comboCount").textContent = state.combo;
  document.getElementById("comboPill").classList.toggle("hot", state.combo >= 3);
  save();
  // 还在"再想想"阶段：停在同一题，等孩子重新选
  if (!rd.locked) return;
  setTimeout(function () {
    if (rd.finished) return;
    if (rd.qi < p.questions.length - 1) {
      rd.qi += 1;
      resetRdQuestion();
      renderReadingQuiz();
    } else {
      finishPassage();
    }
  // 答对看一眼就走；答错要把正确答案读进脑子，留足时间
  }, right ? 1300 : 5000);
}
function finishPassage() {
  var p = READING[rd.idx];
  var total = p.questions.length;
  rd.finished = true;
  if (!state.readDone) state.readDone = {};
  if (!state.readRedo) state.readRedo = {};
  var firstTime = !state.readDone[p.id];
  if (firstTime) state.readDone[p.id] = true;
  /* 通关奖励只在首读给，按正确率分档（全对 12 / 差一题 8 / 其他 5，等于原 10/6/3 的 +2 首读鼓励）。
     重读给 0：否则「重读刷全对」就是第二个无限刷星入口。 */
  var bonus = firstTime ? (rd.correct === total ? 12 : rd.correct >= total - 1 ? 8 : 5) : 0;
  rd.bonus = bonus;
  state.stars += bonus;
  state.totalEarned += bonus;
  // 没全对就标记成"该重读"，下次从这里先出；全对则清掉标记
  if (rd.correct === total) delete state.readRedo[p.id];else state.readRedo[p.id] = rd.correct;
  var goalHit = false;
  if (SCORE.dailyReading !== false) goalHit = bumpDaily(2);
  save();
  renderReadingQuiz();
  document.getElementById("starCount").textContent = state.stars;
  document.getElementById("rdCount").textContent = "第 " + readingDoneCount() + " / " + READING.length + " 篇已读";
  renderDailyPill("reading");
  if (goalHit) setTimeout(showDailyDone, 900);
}
function renderReadingResult() {
  var p = READING[rd.idx];
  var total = p.questions.length;
  var box = document.getElementById("rdResult");
  var tip = rd.correct === total ? "全对！这篇你读透了。" : rd.correct >= total - 1 ? "很不错，只差一点。" : "再读一遍短文，下次会更好。";
  var again = document.getElementById("rdAgainBtn");
  var next = document.getElementById("rdNextBtn");
  box.innerHTML = "";
  var h = document.createElement("div");
  h.className = "rd-done-emoji";
  h.textContent = rd.correct === total ? "🏆" : "📖";
  box.appendChild(h);
  var title = document.createElement("div");
  title.className = "rd-done-title";
  title.textContent = "答对 " + rd.correct + " / " + total + " 题";
  box.appendChild(title);
  var sub = document.createElement("div");
  sub.className = "rd-done-sub";
  sub.textContent = tip + "　已读完 " + readingDoneCount() + " / " + READING.length + " 篇";
  box.appendChild(sub);
  var reward = document.createElement("div");
  reward.className = "rd-done-sub";
  reward.textContent = rd.bonus > 0
    ? "通关奖励 +" + rd.bonus + " ⭐" + (rd.correct === total ? "（全对最高档）" : "　全对能拿 +12 ⭐")
    : "这篇是重读，不再发星 —— 星星留给还没读过的篇目";
  box.appendChild(reward);
  var actions = document.createElement("div");
  actions.className = "rd-done-actions";
  var b1 = document.createElement("button");
  b1.className = "primary";
  b1.id = "rdNextBtn";
  b1.textContent = "▶️ 下一篇";
  b1.addEventListener("click", function () {
    newPassage();
  });
  actions.appendChild(b1);
  var b2 = document.createElement("button");
  b2.id = "rdAgainBtn";
  b2.textContent = "🔄 再读这一篇";
  b2.addEventListener("click", function () {
    rd.qi = 0;
    resetRdQuestion();
    rd.correct = 0;
    rd.finished = false;
    renderReadingQuiz();
  });
  actions.appendChild(b2);
  box.appendChild(actions);
}

document.getElementById("rdPick").addEventListener("change", function (e) {
  jumpPassage(parseInt(e.target.value, 10));
});
// 选项点击：事件委托，题目换掉也不用重新绑定
document.getElementById("rdOpts").addEventListener("click", function (e) {
  var btn = e.target;
  while (btn && btn !== this && !(btn.getAttribute && btn.getAttribute("data-i") !== null)) {
    btn = btn.parentNode;
  }
  if (!btn || btn === this || !btn.getAttribute) return;
  var i = parseInt(btn.getAttribute("data-i"), 10);
  if (isNaN(i)) return;
  answerReading(i);
});
