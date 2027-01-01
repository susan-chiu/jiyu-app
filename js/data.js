// 示範用的人和公告。接上後端後，這個檔案會換成從資料庫讀取。
window.JY = {};
// 先開放高雄，跟後端 districts 表同一份
JY.CITY = '高雄';
JY.AREAS = '鹽埕 鼓山 左營 楠梓 三民 新興 前金 苓雅 前鎮 旗津 小港 鳳山 林園 大寮 大樹 大社 仁武 鳥松 岡山 橋頭 燕巢 田寮 阿蓮 路竹 湖內 茄萣 永安 彌陀 梓官 旗山 美濃 六龜 甲仙 杉林 內門 茂林 桃源 那瑪夏'.split(' ').map(x => x + '區');
// cert: official＝向發證單位查過；seen＝技遇的人看過；null＝未認證
// slots: [幾天後, 幾點]，null 代表已經被別人撕走
JY.PEOPLE = [
  {id:'yijun', name:'怡君', area:'左營區', paper:'blue', teach:'日文', line:'日文會話，點餐問路聊天', wants:['木吉他'], cert:{kind:'seen',name:'JLPT N1'},
   hours:12, n:8, avg:4.9, onTime:'每次都準時到', reply:'通常一小時內', online:true,
   title:'教你開口說日文', big:'會五十音，\n就能開口。', pics:['japanese','onigiri','poster-japanese'], layout:'photo', focus:'50% 22%',
   slots:[[0,20],null,[1,14],[1,16],[2,10],null,[2,11],[5,20]],
   notes:[['第二堂課就敢自己點餐了，還幫我整理筆記。','思妤','用水彩換了 4 小時'],['發音會一個一個抓，很細。','家豪','用程式換了 3 小時'],['像跟朋友聊天，不會緊張。','雅婷','用瑜伽換了 2 小時']],
   hi:'好啊！第一堂我先教日文，不會五十音也沒關係。', then:'你先想三樣想在日本點的東西，我們就從那個開始。'},
  {id:'bohan', name:'柏翰', area:'鼓山區', paper:'yellow', teach:'咖啡', line:'手沖咖啡，也會一點拉花', wants:['攝影','煮飯'], cert:{kind:'official',name:'飲料調製丙級'},
   hours:16, n:9, avg:5.0, onTime:'每次都準時到', reply:'通常半天內', online:false,
   title:'手沖好咖啡', big:'一支壺，\n三分鐘。', pics:['coffee','photo','poster-coffee'], layout:'side', focus:'50% 30%',
   slots:[[1,10],[2,10],null,[4,19],[5,19]],
   notes:[['第四堂，葉子終於像葉子了。','思妤','用水彩換了 4 小時'],['家裡的咖啡從此不酸。','雅婷','用瑜伽換了 2 小時']],
   hi:'說好了！器材我帶，你人來就好。', then:'平常喝淺焙還是深焙？我先挑豆子。'},
  {id:'yating', name:'雅婷', area:'苓雅區', paper:'pink', teach:'瑜伽', line:'睡前伸展，適合久坐的人', wants:['攝影','烘焙'], cert:{kind:'seen',name:'RYT 200'},
   hours:9, n:5, avg:4.8, onTime:'每次都準時到', reply:'通常兩小時內', online:true,
   title:'睡前一起伸展', big:'躺著，\n也算運動。', pics:['yoga','coffee','watercolor'], layout:'side', focus:'50% 30%',
   slots:[[2,9],[3,21],null,[5,21],[7,21]],
   notes:[['肩膀真的鬆了，當天睡很好。','柏翰','用咖啡換了 2 小時'],['會一直提醒我呼吸。','怡君','用日文換了 2 小時']],
   hi:'太好了！準備一張墊子，沒有的話厚毛巾也行。', then:'有沒有哪裡不舒服？我先避開。'},
  {id:'siyu', name:'思妤', area:'三民區', paper:'white', teach:'水彩', line:'水彩，從調色開始', wants:['日文','木吉他'], cert:null,
   hours:10, n:6, avg:4.7, onTime:'每次都準時到', reply:'通常一天內', online:false,
   title:'水彩從調色開始', big:'三個顏色，\n畫一片海。', pics:['watercolor','onigiri','together'], layout:'photo', focus:'50% 60%',
   slots:[[2,15],null,[3,19],[6,15]],
   notes:[['原來不用會畫畫也能開始。','柏翰','用咖啡換了 4 小時'],['顏料怎麼加水講得很清楚。','怡君','用日文換了 4 小時']],
   hi:'好呀，顏料用我的就好。', then:'你想先畫風景還是食物？'},
  {id:'jiahao', name:'家豪', area:'鳳山區', paper:'blue', teach:'程式', line:'寫出第一支小程式', wants:['英文','煮飯'], cert:null,
   hours:7, n:4, avg:4.6, onTime:'遲到過一次', reply:'通常一天內', online:true,
   title:'第一支小程式', big:'不會寫，\n才要來。', pics:['coding','coffee','photo'], layout:'side', focus:'30% 30%',
   slots:[[3,20],null,[4,20],[6,10],[6,14]],
   notes:[['終於看懂錯誤訊息在說什麼。','怡君','用日文換了 3 小時']],
   hi:'沒問題，帶筆電就好，不用先裝東西。', then:'有沒有想做的小工具？從你會用到的開始。'}
];
JY.person = id => JY.PEOPLE.find(p => p.id === id);
JY.TEACH = ['木吉他','攝影','英文','煮飯','烘焙'];
JY.LEARN = ['日文','咖啡','瑜伽','水彩','程式'];
JY.ALIAS = {'日文':'日文會話 日語 日本','咖啡':'手沖咖啡 拉花','瑜伽':'瑜珈 伸展 運動','水彩':'畫畫 繪畫 美術','程式':'寫程式 coding python 電腦','木吉他':'吉他','攝影':'拍照 相機','英文':'英語 多益','煮飯':'料理 做菜 下廚','烘焙':'甜點 蛋糕 麵包'};
JY.SKILLPIC = {'木吉他':'guitar','攝影':'photo','烘焙':'onigiri','煮飯':'onigiri','日文':'japanese','咖啡':'coffee','瑜伽':'yoga','水彩':'watercolor','程式':'coding'};
JY.ALT = {japanese:'短髮女生在窗邊寫筆記',onigiri:'一盤飯糰',coffee:'手沖咖啡',photo:'舉著相機的男生',yoga:'盤腿靜坐的長髮女生',watercolor:'正在畫水彩的手',coding:'戴眼鏡的男生在用筆電',guitar:'戴藍帽子的男生彈木吉他',together:'兩個人一起看筆記',tonight:'窗外的夜景與桌燈','poster-japanese':'鳥居海報','poster-coffee':'手沖咖啡海報','poster-guitar':'吉他海報'};
JY.PAPERS = ['yellow','blue','pink','white'];
JY.PARTS = [[3,19,'週三晚上'],[4,19,'週四晚上'],[5,19,'週五晚上'],[6,10,'週六早上'],[6,14,'週六下午'],[0,10,'週日早上'],[0,14,'週日下午']];
JY.PLACES = ['線上','咖啡店','圖書館','公園','社區教室'];
JY.PLACETIP = {'咖啡店':'有店員、有其他客人，最適合第一次。','圖書館':'先問能不能說話，討論室比較方便。','公園':'選白天、人多的那一區。','社區教室':'先確認當天有開放。'};
