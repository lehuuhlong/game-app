/**
 * Simplified Chinese word list for Keystroke Comet, grouped by approximate HSK level (1 -> 6).
 * Format per entry: "hanzi:tone-marked pinyin" with one space between syllables, entries
 * separated by ";". The player types toneless pinyin (typing.ts strips the tones; ü -> v or u).
 * Curated for this game; family-friendly.
 */

import type { WordList } from './index';

const entries = (block: string) =>
  block
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const [text, reading] = item.split(':');
      return { text: text.trim(), reading: (reading ?? '').trim() };
    });

export const ZH_WORDS: WordList = {
  hsk1: entries(`
    你好:nǐ hǎo; 谢谢:xiè xie; 再见:zài jiàn; 老师:lǎo shī; 学生:xué sheng; 朋友:péng you;
    妈妈:mā ma; 爸爸:bà ba; 儿子:ér zi; 女儿:nǚ ér; 猫:māo; 狗:gǒu; 水:shuǐ; 米饭:mǐ fàn;
    苹果:píng guǒ; 茶:chá; 杯子:bēi zi; 桌子:zhuō zi; 椅子:yǐ zi; 电脑:diàn nǎo; 电视:diàn shì;
    电影:diàn yǐng; 飞机:fēi jī; 出租车:chū zū chē; 医生:yī shēng; 医院:yī yuàn; 学校:xué xiào;
    商店:shāng diàn; 饭店:fàn diàn; 中国:zhōng guó; 北京:běi jīng; 天气:tiān qì; 今天:jīn tiān;
    明天:míng tiān; 昨天:zuó tiān; 上午:shàng wǔ; 中午:zhōng wǔ; 下午:xià wǔ; 月:yuè; 星期:xīng qī;
    衣服:yī fu; 东西:dōng xi; 名字:míng zi; 汉字:hàn zì; 喜欢:xǐ huan; 认识:rèn shi; 睡觉:shuì jiào;
    读书:dú shū; 写字:xiě zì; 漂亮:piào liang; 高兴:gāo xìng; 先生:xiān sheng; 小姐:xiǎo jiě;
    同学:tóng xué; 工作:gōng zuò; 水果:shuǐ guǒ; 菜:cài; 书:shū; 家:jiā; 热:rè; 冷:lěng;
    看见:kàn jiàn; 下雨:xià yǔ; 回:huí
  `),
  hsk2: entries(`
    唱歌:chàng gē; 跳舞:tiào wǔ; 旅游:lǚ yóu; 运动:yùn dòng; 足球:zú qiú; 篮球:lán qiú;
    游泳:yóu yǒng; 跑步:pǎo bù; 咖啡:kā fēi; 牛奶:niú nǎi; 鸡蛋:jī dàn; 西瓜:xī guā; 羊肉:yáng ròu;
    面条:miàn tiáo; 手表:shǒu biǎo; 手机:shǒu jī; 报纸:bào zhǐ; 公司:gōng sī; 机场:jī chǎng;
    教室:jiào shì; 房间:fáng jiān; 眼睛:yǎn jing; 身体:shēn tǐ; 生日:shēng rì; 时间:shí jiān;
    早上:zǎo shang; 晚上:wǎn shang; 去年:qù nián; 丈夫:zhàng fu; 妻子:qī zi; 孩子:hái zi;
    哥哥:gē ge; 姐姐:jiě jie; 弟弟:dì di; 妹妹:mèi mei; 颜色:yán sè; 红色:hóng sè; 白色:bái sè;
    黑色:hēi sè; 快乐:kuài lè; 问题:wèn tí; 考试:kǎo shì; 课本:kè běn; 准备:zhǔn bèi; 介绍:jiè shào;
    帮助:bāng zhù; 希望:xī wàng; 知道:zhī dào; 觉得:jué de; 已经:yǐ jīng; 一起:yì qǐ; 便宜:pián yi;
    新鲜:xīn xiān; 休息:xiū xi; 门票:mén piào; 自行车:zì xíng chē; 公共汽车:gōng gòng qì chē;
    宾馆:bīn guǎn; 服务员:fú wù yuán; 雪:xuě
  `),
  hsk3: entries(`
    熊猫:xióng māo; 动物:dòng wù; 鸟:niǎo; 草:cǎo; 花园:huā yuán; 公园:gōng yuán; 地图:dì tú;
    地铁:dì tiě; 环境:huán jìng; 季节:jì jié; 春天:chūn tiān; 夏天:xià tiān; 秋天:qiū tiān;
    冬天:dōng tiān; 太阳:tài yáng; 月亮:yuè liang; 世界:shì jiè; 历史:lì shǐ; 文化:wén huà;
    音乐:yīn yuè; 节日:jié rì; 礼物:lǐ wù; 蛋糕:dàn gāo; 香蕉:xiāng jiāo; 面包:miàn bāo;
    冰箱:bīng xiāng; 电梯:diàn tī; 照片:zhào piàn; 照相机:zhào xiàng jī; 行李箱:xíng li xiāng;
    护照:hù zhào; 银行:yín háng; 超市:chāo shì; 邻居:lín jū; 同事:tóng shì; 校长:xiào zhǎng;
    司机:sī jī; 经理:jīng lǐ; 年级:nián jí; 数学:shù xué; 体育:tǐ yù; 作业:zuò yè; 词典:cí diǎn;
    故事:gù shi; 兴趣:xìng qù; 习惯:xí guàn; 健康:jiàn kāng; 安静:ān jìng; 干净:gān jìng;
    聪明:cōng ming; 热情:rè qíng; 认真:rèn zhēn; 简单:jiǎn dān; 重要:zhòng yào; 满意:mǎn yì;
    奇怪:qí guài; 关心:guān xīn; 检查:jiǎn chá; 解决:jiě jué; 练习:liàn xí; 选择:xuǎn zé;
    游戏:yóu xì; 绿色:lǜ sè
  `),
  hsk4: entries(`
    宇宙:yǔ zhòu; 地球:dì qiú; 森林:sēn lín; 海洋:hǎi yáng; 沙漠:shā mò; 风景:fēng jǐng;
    气候:qì hòu; 温度:wēn dù; 空气:kōng qì; 污染:wū rǎn; 科学:kē xué; 技术:jì shù; 经济:jīng jì;
    法律:fǎ lǜ; 艺术:yì shù; 演出:yǎn chū; 观众:guān zhòng; 京剧:jīng jù; 功夫:gōng fu;
    友谊:yǒu yì; 感情:gǎn qíng; 态度:tài du; 性格:xìng gé; 能力:néng lì; 经验:jīng yàn;
    知识:zhī shi; 信心:xìn xīn; 勇敢:yǒng gǎn; 耐心:nài xīn; 骄傲:jiāo ào; 幽默:yōu mò;
    轻松:qīng sōng; 精彩:jīng cǎi; 丰富:fēng fù; 详细:xiáng xì; 准确:zhǔn què; 严格:yán gé;
    积极:jī jí; 普遍:pǔ biàn; 优秀:yōu xiù; 交通:jiāo tōng; 高速公路:gāo sù gōng lù;
    加油站:jiā yóu zhàn; 博物馆:bó wù guǎn; 图书馆:tú shū guǎn; 志愿者:zhì yuàn zhě;
    表演:biǎo yǎn; 比赛:bǐ sài; 冠军:guàn jūn; 成功:chéng gōng; 失败:shī bài; 计划:jì huà;
    目的:mù dì; 理想:lǐ xiǎng; 方向:fāng xiàng; 距离:jù lí; 数量:shù liàng; 质量:zhì liàng
  `),
  hsk5: entries(`
    宇航员:yǔ háng yuán; 卫星:wèi xīng; 火箭:huǒ jiàn; 彩虹:cǎi hóng; 闪电:shǎn diàn;
    沙滩:shā tān; 海鲜:hǎi xiān; 风格:fēng gé; 传统:chuán tǒng; 文明:wén míng; 哲学:zhé xué;
    心理:xīn lǐ; 逻辑:luó jí; 概念:gài niàn; 观点:guān diǎn; 规律:guī lǜ; 现象:xiàn xiàng;
    资源:zī yuán; 能源:néng yuán; 设备:shè bèi; 软件:ruǎn jiàn; 硬件:yìng jiàn; 数据:shù jù;
    网络:wǎng luò; 效率:xiào lǜ; 产品:chǎn pǐn; 市场:shì chǎng; 合作:hé zuò; 竞争:jìng zhēng;
    创造:chuàng zào; 发明:fā míng; 探索:tàn suǒ; 挑战:tiǎo zhàn; 突破:tū pò; 坚持:jiān chí;
    珍惜:zhēn xī; 欣赏:xīn shǎng; 温柔:wēn róu; 善良:shàn liáng; 谦虚:qiān xū; 灵活:líng huó;
    独特:dú tè; 神秘:shén mì; 宝贵:bǎo guì; 辉煌:huī huáng; 灿烂:càn làn; 舒适:shū shì;
    和平:hé píng; 自由:zì yóu; 幸福:xìng fú; 未来:wèi lái; 记忆:jì yì; 想象:xiǎng xiàng;
    智慧:zhì huì; 象棋:xiàng qí; 太极拳:tài jí quán
  `),
  hsk6: entries(`
    天文学:tiān wén xué; 银河系:yín hé xì; 星座:xīng zuò; 流星:liú xīng; 陨石:yǔn shí;
    极光:jí guāng; 探测器:tàn cè qì; 轨道:guǐ dào; 光年:guāng nián; 黎明:lí míng; 蔚蓝:wèi lán;
    璀璨:cuǐ càn; 辽阔:liáo kuò; 巍峨:wēi é; 浩瀚:hào hàn; 磅礴:páng bó; 瑰丽:guī lì;
    恢弘:huī hóng; 斑斓:bān lán; 朦胧:méng lóng; 静谧:jìng mì; 惬意:qiè yì; 憧憬:chōng jǐng;
    锲而不舍:qiè ér bù shě; 坚韧:jiān rèn; 毅力:yì lì; 睿智:ruì zhì; 卓越:zhuó yuè;
    精湛:jīng zhàn; 匠心:jiàng xīn; 典范:diǎn fàn; 渊博:yuān bó; 深邃:shēn suì; 透彻:tòu chè;
    敏锐:mǐn ruì; 缜密:zhěn mì; 严谨:yán jǐn; 斟酌:zhēn zhuó; 揣摩:chuǎi mó; 借鉴:jiè jiàn;
    弘扬:hóng yáng; 传承:chuán chéng; 繁荣:fán róng; 昌盛:chāng shèng; 演变:yǎn biàn;
    沿袭:yán xí; 契机:qì jī; 里程碑:lǐ chéng bēi; 举世瞩目:jǔ shì zhǔ mù;
    栩栩如生:xǔ xǔ rú shēng; 络绎不绝:luò yì bù jué; 津津有味:jīn jīn yǒu wèi;
    一丝不苟:yì sī bù gǒu; 迫不及待:pò bù jí dài; 兴高采烈:xìng gāo cǎi liè
  `),
};
