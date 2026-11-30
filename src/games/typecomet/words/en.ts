/**
 * English word list for Keystroke Comet, grouped by approximate CEFR level (A1 -> C2).
 * Curated for this game: family-friendly, lowercase a–z only. The hand-picked words come first in
 * each level, followed by the full headword lists: CEFR-J Wordlist v1.5 (A1–B2, Tono Lab, TUFS)
 * and the Octanove Vocabulary Profile (C1–C2, CC BY-SA 4.0); single a–z words only, British
 * spelling where a headword has variants. IPA from Wiktionary (CC BY-SA, UK/RP where given).
 *
 * One entry per line: `word | Vietnamese meaning | IPA`. A comet shows the Vietnamese meaning and
 * the IPA (British, without slashes); the player types the English word. The Vietnamese meanings
 * are user-requested game content and, like the Japanese and Chinese lists, the only non-English
 * text in this game.
 */

import type { WordList } from './index';

const entries = (block: string) =>
  block
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [text, meaning, ipa] = line.split('|').map((part) => part.trim());
      return { text, meaning: meaning || undefined, ipa: ipa || undefined };
    });

export const EN_WORDS: WordList = {
  a1: entries(`
    am | là (thì) | æm
    an | một (mạo từ) | æn
    arm | cánh tay | ɑːm
    art | nghệ thuật | ɑːt
    bag | cái túi | bæɡ
    ball | quả bóng | bɔːl
    bed | cái giường | bed
    big | to, lớn | bɪɡ
    bike | xe đạp | baɪk
    bird | con chim | bɜːd
    blue | màu xanh dương | bluː
    boat | con thuyền | bəʊt
    body | cơ thể | ˈbɒdi
    book | quyển sách | bʊk
    box | cái hộp | bɒks
    boy | cậu bé | bɔɪ
    bread | bánh mì | bred
    brother | anh/em trai | ˈbrʌðə
    bus | xe buýt | bʌs
    cake | bánh ngọt | keɪk
    car | xe hơi | kɑː
    cat | con mèo | kæt
    chair | cái ghế | tʃeə
    city | thành phố | ˈsɪti
    coat | áo choàng | kəʊt
    cold | lạnh | kəʊld
    cook | nấu ăn | kʊk
    cow | con bò | kaʊ
    cup | cái cốc | kʌp
    day | ngày | deɪ
    desk | bàn học | desk
    dog | con chó | dɒɡ
    door | cánh cửa | dɔː
    duck | con vịt | dʌk
    ear | cái tai | ɪə
    eat | ăn | iːt
    egg | quả trứng | eɡ
    eye | con mắt | aɪ
    face | khuôn mặt | feɪs
    farm | nông trại | fɑːm
    fish | con cá | fɪʃ
    five | số năm | faɪv
    flag | lá cờ | flæɡ
    food | thức ăn | fuːd
    foot | bàn chân | fʊt
    fork | cái nĩa | fɔːk
    frog | con ếch | frɒɡ
    game | trò chơi | ɡeɪm
    gift | món quà | ɡɪft
    girl | cô bé | ɡɜːl
    good | tốt | ɡʊd
    green | màu xanh lá | ɡriːn
    hand | bàn tay | hænd
    happy | vui vẻ | ˈhæpi
    hat | cái mũ | hæt
    home | nhà, tổ ấm | həʊm
    horse | con ngựa | hɔːs
    hot | nóng | hɒt
    house | ngôi nhà | haʊs
    ice | nước đá | aɪs
    jam | mứt | dʒæm
    juice | nước ép | dʒuːs
    key | chìa khóa | kiː
    kite | con diều | kaɪt
    lamp | cái đèn | læmp
    leg | cái chân | leɡ
    lemon | quả chanh vàng | ˈlemən
    lion | con sư tử | ˈlaɪən
    milk | sữa | mɪlk
    moon | mặt trăng | muːn
    name | tên | neɪm
    nose | cái mũi | nəʊz
    orange | quả cam | ˈɒrɪndʒ
    park | công viên | pɑːk
    pen | cây bút | pen
    pig | con lợn | pɪɡ
    pink | màu hồng | pɪŋk
    rain | mưa | reɪn
    red | màu đỏ | red
    ring | chiếc nhẫn | rɪŋ
    road | con đường | rəʊd
    room | căn phòng | ruːm
    run | chạy | rʌn
    sea | biển | siː
    shoe | chiếc giày | ʃuː
    shop | cửa hàng | ʃɒp
    sing | hát | sɪŋ
    sister | chị/em gái | ˈsɪstə
    sky | bầu trời | skaɪ
    small | nhỏ | smɔːl
    snow | tuyết | snəʊ
    sock | chiếc tất | sɒk
    sun | mặt trời | sʌn
    swim | bơi | swɪm
    table | cái bàn | ˈteɪbl
    tea | trà | tiː
    tree | cái cây | triː
    van | xe tải nhỏ | væn
    water | nước | ˈwɔːtə
    week | tuần | wiːk
    window | cửa sổ | ˈwɪndəʊ
    yellow | màu vàng | ˈjeləʊ
    zoo | sở thú | zuː
  `),
  a2: entries(`
    autumn | mùa thu | ˈɔːtəm
    bakery | tiệm bánh | ˈbeɪkəri
    beach | bãi biển | biːtʃ
    bottle | cái chai | ˈbɒtl
    bridge | cây cầu | brɪdʒ
    camera | máy ảnh | ˈkæmərə
    candle | cây nến | ˈkændl
    castle | lâu đài | ˈkɑːsl
    cheese | phô mai | tʃiːz
    circle | hình tròn | ˈsɜːkl
    cloud | đám mây | klaʊd
    coffee | cà phê | ˈkɒfi
    comb | cái lược | kəʊm
    corner | góc | ˈkɔːnə
    cousin | anh chị em họ | ˈkʌzn
    dance | nhảy múa | dɑːns
    dinner | bữa tối | ˈdɪnə
    doctor | bác sĩ | ˈdɒktə
    dream | giấc mơ | driːm
    engine | động cơ | ˈendʒɪn
    evening | buổi tối | ˈiːvnɪŋ
    forest | khu rừng | ˈfɒrɪst
    garden | khu vườn | ˈɡɑːdn
    guitar | đàn ghi-ta | ɡɪˈtɑː
    hammer | cái búa | ˈhæmə
    helmet | mũ bảo hiểm | ˈhelmɪt
    holiday | kỳ nghỉ | ˈhɒlədeɪ
    honey | mật ong | ˈhʌni
    island | hòn đảo | ˈaɪlənd
    jacket | áo khoác | ˈdʒækɪt
    jungle | rừng rậm | ˈdʒʌŋɡl
    kettle | ấm đun nước | ˈketl
    kitchen | nhà bếp | ˈkɪtʃɪn
    ladder | cái thang | ˈlædə
    lake | hồ nước | leɪk
    letter | lá thư | ˈletə
    library | thư viện | ˈlaɪbrəri
    lunch | bữa trưa | lʌntʃ
    market | khu chợ | ˈmɑːkɪt
    metal | kim loại | ˈmetl
    minute | phút | ˈmɪnɪt
    mirror | cái gương | ˈmɪrə
    monkey | con khỉ | ˈmʌŋki
    morning | buổi sáng | ˈmɔːnɪŋ
    museum | bảo tàng | mjuˈziːəm
    music | âm nhạc | ˈmjuːzɪk
    needle | cây kim | ˈniːdl
    number | con số | ˈnʌmbə
    ocean | đại dương | ˈəʊʃn
    office | văn phòng | ˈɒfɪs
    orchard | vườn cây ăn quả | ˈɔːtʃəd
    pancake | bánh kếp | ˈpænkeɪk
    parrot | con vẹt | ˈpærət
    pepper | hạt tiêu | ˈpepə
    picnic | buổi dã ngoại | ˈpɪknɪk
    pillow | cái gối | ˈpɪləʊ
    pirate | cướp biển | ˈpaɪrət
    planet | hành tinh | ˈplænɪt
    pocket | túi áo | ˈpɒkɪt
    puzzle | câu đố | ˈpʌzl
    rabbit | con thỏ | ˈræbɪt
    river | dòng sông | ˈrɪvə
    rocket | tên lửa | ˈrɒkɪt
    salad | rau trộn | ˈsæləd
    sandwich | bánh mì kẹp | ˈsænwɪdʒ
    school | trường học | skuːl
    season | mùa | ˈsiːzn
    shadow | cái bóng | ˈʃædəʊ
    silver | bạc | ˈsɪlvə
    spoon | cái thìa | spuːn
    station | nhà ga | ˈsteɪʃn
    summer | mùa hè | ˈsʌmə
    sweater | áo len | ˈswetə
    ticket | tấm vé | ˈtɪkɪt
    tiger | con hổ | ˈtaɪɡə
    tomato | quả cà chua | təˈmɑːtəʊ
    tunnel | đường hầm | ˈtʌnl
    turtle | con rùa | ˈtɜːtl
    uncle | chú, bác | ˈʌŋkl
    village | ngôi làng | ˈvɪlɪdʒ
    violin | đàn vi-ô-lông | ˌvaɪəˈlɪn
    wallet | cái ví | ˈwɒlɪt
    winter | mùa đông | ˈwɪntə
    yogurt | sữa chua | ˈjɒɡət
  `),
  b1: entries(`
    adventure | cuộc phiêu lưu | ədˈventʃə
    ancient | cổ xưa | ˈeɪnʃənt
    balance | sự cân bằng | ˈbæləns
    balloon | quả bóng bay | bəˈluːn
    battery | cục pin | ˈbætri
    blanket | cái chăn | ˈblæŋkɪt
    business | kinh doanh | ˈbɪznəs
    cabinet | tủ đựng đồ | ˈkæbɪnət
    calendar | lịch | ˈkælɪndə
    captain | thuyền trưởng | ˈkæptɪn
    careful | cẩn thận | ˈkeəfl
    celebrate | ăn mừng | ˈselɪbreɪt
    century | thế kỷ | ˈsentʃəri
    chemistry | hóa học | ˈkemɪstri
    climate | khí hậu | ˈklaɪmət
    collect | sưu tầm | kəˈlekt
    comfort | sự thoải mái | ˈkʌmfət
    compass | la bàn | ˈkʌmpəs
    costume | trang phục | ˈkɒstjuːm
    crystal | pha lê | ˈkrɪstl
    culture | văn hóa | ˈkʌltʃə
    customer | khách hàng | ˈkʌstəmə
    dentist | nha sĩ | ˈdentɪst
    describe | miêu tả | dɪˈskraɪb
    diamond | kim cương | ˈdaɪəmənd
    dolphin | cá heo | ˈdɒlfɪn
    elephant | con voi | ˈelɪfənt
    energy | năng lượng | ˈenədʒi
    evidence | bằng chứng | ˈevɪdəns
    excited | hào hứng | ɪkˈsaɪtɪd
    explore | khám phá | ɪkˈsplɔː
    factory | nhà máy | ˈfæktri
    feather | lông vũ | ˈfeðə
    festival | lễ hội | ˈfestɪvl
    fortune | vận may | ˈfɔːtʃuːn
    gallery | phòng trưng bày | ˈɡæləri
    giraffe | hươu cao cổ | dʒəˈrɑːf
    glacier | sông băng | ˈɡlæsiə
    harvest | mùa gặt | ˈhɑːvɪst
    helpful | hữu ích | ˈhelpfl
    history | lịch sử | ˈhɪstri
    horizon | đường chân trời | həˈraɪzn
    imagine | tưởng tượng | ɪˈmædʒɪn
    interview | phỏng vấn | ˈɪntəvjuː
    journey | chuyến đi | ˈdʒɜːni
    kingdom | vương quốc | ˈkɪŋdəm
    knowledge | kiến thức | ˈnɒlɪdʒ
    language | ngôn ngữ | ˈlæŋɡwɪdʒ
    lantern | đèn lồng | ˈlæntən
    laughter | tiếng cười | ˈlɑːftə
    machine | máy móc | məˈʃiːn
    magazine | tạp chí | ˌmæɡəˈziːn
    medicine | thuốc | ˈmedsn
    message | tin nhắn | ˈmesɪdʒ
    mountain | ngọn núi | ˈmaʊntən
    mystery | điều bí ẩn | ˈmɪstri
    natural | tự nhiên | ˈnætʃrəl
    neighbor | hàng xóm | ˈneɪbə
    notebook | sổ tay | ˈnəʊtbʊk
    opinion | ý kiến | əˈpɪnjən
    painting | bức tranh | ˈpeɪntɪŋ
    passenger | hành khách | ˈpæsɪndʒə
    penguin | chim cánh cụt | ˈpeŋɡwɪn
    perfume | nước hoa | ˈpɜːfjuːm
    pilot | phi công | ˈpaɪlət
    practice | luyện tập | ˈpræktɪs
    program | chương trình | ˈprəʊɡræm
    pyramid | kim tự tháp | ˈpɪrəmɪd
    question | câu hỏi | ˈkwestʃən
    rainbow | cầu vồng | ˈreɪnbəʊ
    recipe | công thức nấu ăn | ˈresəpi
    science | khoa học | ˈsaɪəns
    shoulder | bờ vai | ˈʃəʊldə
    signal | tín hiệu | ˈsɪɡnəl
    soldier | người lính | ˈsəʊldʒə
    spider | con nhện | ˈspaɪdə
    stadium | sân vận động | ˈsteɪdiəm
    stomach | dạ dày | ˈstʌmək
    suitcase | va li | ˈsuːtkeɪs
    surprise | sự bất ngờ | səˈpraɪz
    thunder | sấm | ˈθʌndə
    tornado | lốc xoáy | tɔːˈneɪdəʊ
    traffic | giao thông | ˈtræfɪk
    treasure | kho báu | ˈtreʒə
    umbrella | cái ô | ʌmˈbrelə
    universe | vũ trụ | ˈjuːnɪvɜːs
    vacation | kỳ nghỉ phép | vəˈkeɪʃn
    volcano | núi lửa | vɒlˈkeɪnəʊ
    weather | thời tiết | ˈweðə
    whistle | cái còi | ˈwɪsl
  `),
  b2: entries(`
    abundant | dồi dào | əˈbʌndənt
    accurate | chính xác | ˈækjərət
    achievement | thành tựu | əˈtʃiːvmənt
    admiration | sự ngưỡng mộ | ˌædməˈreɪʃn
    agriculture | nông nghiệp | ˈæɡrɪkʌltʃə
    ambition | tham vọng | æmˈbɪʃn
    analysis | sự phân tích | əˈnæləsɪs
    apparatus | dụng cụ, bộ máy | ˌæpəˈreɪtəs
    architect | kiến trúc sư | ˈɑːkɪtekt
    astronomy | thiên văn học | əˈstrɒnəmi
    attitude | thái độ | ˈætɪtjuːd
    authentic | xác thực | ɔːˈθentɪk
    boundary | ranh giới | ˈbaʊndri
    brilliant | xuất sắc | ˈbrɪliənt
    calculate | tính toán | ˈkælkjuleɪt
    campaign | chiến dịch | kæmˈpeɪn
    category | hạng mục | ˈkætəɡəri
    ceremony | buổi lễ | ˈserəməni
    challenge | thử thách | ˈtʃælɪndʒ
    character | nhân vật | ˈkærəktə
    circulate | lưu thông | ˈsɜːkjəleɪt
    colleague | đồng nghiệp | ˈkɒliːɡ
    commitment | sự cam kết | kəˈmɪtmənt
    community | cộng đồng | kəˈmjuːnəti
    compromise | sự thỏa hiệp | ˈkɒmprəmaɪz
    confident | tự tin | ˈkɒnfɪdənt
    consequence | hậu quả | ˈkɒnsɪkwəns
    construct | xây dựng | kənˈstrʌkt
    contribute | đóng góp | kənˈtrɪbjuːt
    curiosity | sự tò mò | ˌkjʊəriˈɒsəti
    democracy | nền dân chủ | dɪˈmɒkrəsi
    demonstrate | chứng minh | ˈdemənstreɪt
    determine | xác định | dɪˈtɜːmɪn
    distinguish | phân biệt | dɪˈstɪŋɡwɪʃ
    efficient | hiệu quả | ɪˈfɪʃnt
    element | yếu tố | ˈelɪmənt
    emphasize | nhấn mạnh | ˈemfəsaɪz
    encourage | khuyến khích | ɪnˈkʌrɪdʒ
    enormous | khổng lồ | ɪˈnɔːməs
    environment | môi trường | ɪnˈvaɪrənmənt
    equipment | trang thiết bị | ɪˈkwɪpmənt
    estimate | ước tính | ˈestɪmeɪt
    evaluate | đánh giá | ɪˈvæljueɪt
    exaggerate | phóng đại | ɪɡˈzædʒəreɪt
    expedition | cuộc thám hiểm | ˌekspəˈdɪʃn
    familiar | quen thuộc | fəˈmɪliə
    fascinate | mê hoặc | ˈfæsɪneɪt
    flexible | linh hoạt | ˈfleksəbl
    frequency | tần suất | ˈfriːkwənsi
    generous | hào phóng | ˈdʒenərəs
    gradual | dần dần | ˈɡrædʒuəl
    guarantee | bảo đảm | ˌɡærənˈtiː
    identity | danh tính | aɪˈdentəti
    illustrate | minh họa | ˈɪləstreɪt
    immense | bao la | ɪˈmens
    influence | sự ảnh hưởng | ˈɪnfluəns
    innovation | sự đổi mới | ˌɪnəˈveɪʃn
    investigate | điều tra | ɪnˈvestɪɡeɪt
    landscape | phong cảnh | ˈlændskeɪp
    magnitude | độ lớn | ˈmæɡnɪtjuːd
    manuscript | bản thảo | ˈmænjuskrɪpt
    negotiate | đàm phán | nɪˈɡəʊʃieɪt
    objective | mục tiêu | əbˈdʒektɪv
    obstacle | chướng ngại vật | ˈɒbstəkl
    opportunity | cơ hội | ˌɒpəˈtjuːnəti
    orchestra | dàn nhạc | ˈɔːkɪstrə
    perspective | góc nhìn | pəˈspektɪv
    phenomenon | hiện tượng | fəˈnɒmɪnən
    portfolio | hồ sơ năng lực | pɔːtˈfəʊliəʊ
    precious | quý giá | ˈpreʃəs
    priority | sự ưu tiên | praɪˈɒrəti
    property | tài sản | ˈprɒpəti
    publication | ấn phẩm | ˌpʌblɪˈkeɪʃn
    recommend | đề xuất | ˌrekəˈmend
    reluctant | miễn cưỡng | rɪˈlʌktənt
    resource | tài nguyên | rɪˈzɔːs
    satellite | vệ tinh | ˈsætəlaɪt
    significant | quan trọng | sɪɡˈnɪfɪkənt
    strategy | chiến lược | ˈstrætədʒi
    sufficient | đủ | səˈfɪʃnt
    telescope | kính thiên văn | ˈtelɪskəʊp
    temperature | nhiệt độ | ˈtemprətʃə
    transform | biến đổi | trænsˈfɔːm
    tremendous | to lớn | trəˈmendəs
    vocabulary | từ vựng | vəˈkæbjələri
  `),
  c1: entries(`
    abstraction | sự trừu tượng | æbˈstrækʃn
    accelerate | tăng tốc | əkˈseləreɪt
    accommodate | cung cấp chỗ ở | əˈkɒmədeɪt
    acknowledge | thừa nhận | əkˈnɒlɪdʒ
    adaptation | sự thích nghi | ˌædæpˈteɪʃn
    advocate | ủng hộ | ˈædvəkeɪt
    allocate | phân bổ | ˈæləkeɪt
    ambiguous | mơ hồ | æmˈbɪɡjuəs
    analogy | phép so sánh | əˈnælədʒi
    anticipate | lường trước | ænˈtɪsɪpeɪt
    articulate | diễn đạt rõ ràng | ɑːˈtɪkjuleɪt
    assertion | sự khẳng định | əˈsɜːʃn
    benevolent | nhân từ | bəˈnevələnt
    breakthrough | bước đột phá | ˈbreɪkθruː
    catalyst | chất xúc tác | ˈkætəlɪst
    coherent | mạch lạc | kəʊˈhɪərənt
    collaborate | hợp tác | kəˈlæbəreɪt
    commemorate | tưởng niệm | kəˈmeməreɪt
    comprehensive | toàn diện | ˌkɒmprɪˈhensɪv
    conscientious | tận tâm | ˌkɒnʃiˈenʃəs
    consensus | sự đồng thuận | kənˈsensəs
    contemplate | suy ngẫm | ˈkɒntəmpleɪt
    conventional | thông thường | kənˈvenʃənl
    credibility | sự tín nhiệm | ˌkredəˈbɪləti
    culminate | lên đến đỉnh điểm | ˈkʌlmɪneɪt
    deliberate | cố ý | dɪˈlɪbərət
    diligent | siêng năng | ˈdɪlɪdʒənt
    discrepancy | sự chênh lệch | dɪˈskrepənsi
    disseminate | phổ biến | dɪˈsemɪneɪt
    elaborate | công phu | ɪˈlæbərət
    eloquent | hùng hồn | ˈeləkwənt
    empirical | thực nghiệm | ɪmˈpɪrɪkl
    endeavor | nỗ lực | ɪnˈdevə
    enhance | nâng cao | ɪnˈhɑːns
    equilibrium | trạng thái cân bằng | ˌiːkwɪˈlɪbriəm
    exemplify | làm ví dụ | ɪɡˈzemplɪfaɪ
    extraordinary | phi thường | ɪkˈstrɔːdnri
    facilitate | tạo điều kiện | fəˈsɪlɪteɪt
    feasible | khả thi | ˈfiːzəbl
    formidable | đáng gờm | fəˈmɪdəbl
    fundamental | cơ bản | ˌfʌndəˈmentl
    hypothesis | giả thuyết | haɪˈpɒθəsɪs
    implication | hàm ý | ˌɪmplɪˈkeɪʃn
    incentive | động lực | ɪnˈsentɪv
    inevitable | không thể tránh khỏi | ɪnˈevɪtəbl
    ingenious | khéo léo | ɪnˈdʒiːniəs
    inherent | vốn có | ɪnˈhɪərənt
    integrity | sự chính trực | ɪnˈteɡrəti
    intricate | phức tạp | ˈɪntrɪkət
    intuitive | trực quan | ɪnˈtjuːɪtɪv
    meticulous | tỉ mỉ | məˈtɪkjələs
    momentum | đà, động lượng | məˈmentəm
    notwithstanding | mặc dù | ˌnɒtwɪθˈstændɪŋ
    paradigm | mô hình | ˈpærədaɪm
    perpetual | vĩnh viễn | pəˈpetʃuəl
    persevere | kiên trì | ˌpɜːsɪˈvɪə
    pragmatic | thực dụng | præɡˈmætɪk
    precedent | tiền lệ | ˈpresɪdənt
    proficient | thành thạo | prəˈfɪʃnt
    prominent | nổi bật | ˈprɒmɪnənt
    proportion | tỷ lệ | prəˈpɔːʃn
    reconcile | hòa giải | ˈrekənsaɪl
    resilient | kiên cường | rɪˈzɪliənt
    rigorous | nghiêm ngặt | ˈrɪɡərəs
    scrutiny | sự soi xét | ˈskruːtəni
    simultaneous | đồng thời | ˌsɪmlˈteɪniəs
    sophisticated | tinh vi | səˈfɪstɪkeɪtɪd
    spontaneous | tự phát | spɒnˈteɪniəs
    substantial | đáng kể | səbˈstænʃl
    sustainable | bền vững | səˈsteɪnəbl
    threshold | ngưỡng | ˈθreʃhəʊld
    tranquil | yên bình | ˈtræŋkwɪl
    unprecedented | chưa từng có | ʌnˈpresɪdentɪd
    versatile | đa năng | ˈvɜːsətaɪl
    vigorous | mạnh mẽ | ˈvɪɡərəs
  `),
  c2: entries(`
    acquiesce | bằng lòng | ˌækwiˈes
    alacrity | sự sốt sắng | əˈlækrəti
    ameliorate | cải thiện | əˈmiːliəreɪt
    anachronism | sự lỗi thời | əˈnækrənɪzəm
    antithesis | sự đối lập | ænˈtɪθəsɪs
    apocryphal | không xác thực | əˈpɒkrɪfl
    assiduous | cần mẫn | əˈsɪdjuəs
    circumlocution | lối nói vòng vo | ˌsɜːkəmləˈkjuːʃn
    circumspect | thận trọng | ˈsɜːkəmspekt
    cognizant | nhận thức được | ˈkɒɡnɪzənt
    commensurate | tương xứng | kəˈmenʃərət
    conflagration | đám cháy lớn | ˌkɒnfləˈɡreɪʃn
    conundrum | câu hỏi hóc búa | kəˈnʌndrəm
    corroborate | xác nhận | kəˈrɒbəreɪt
    deleterious | có hại | ˌdeləˈtɪəriəs
    delineate | phác họa | dɪˈlɪnieɪt
    denouement | đoạn kết | deɪˈnuːmɒ̃
    dichotomy | sự phân đôi | daɪˈkɒtəmi
    disingenuous | không thành thật | ˌdɪsɪnˈdʒenjuəs
    ebullient | sôi nổi | ɪˈbʌliənt
    efficacious | công hiệu | ˌefɪˈkeɪʃəs
    effervescent | sủi bọt | ˌefəˈvesnt
    egregious | nghiêm trọng | ɪˈɡriːdʒiəs
    enigmatic | khó hiểu, bí ẩn | ˌenɪɡˈmætɪk
    ephemeral | phù du | ɪˈfemərəl
    equanimity | sự điềm tĩnh | ˌekwəˈnɪməti
    equivocal | nước đôi | ɪˈkwɪvəkl
    esoteric | bí truyền | ˌesəˈterɪk
    exacerbate | làm trầm trọng thêm | ɪɡˈzæsəbeɪt
    exculpate | minh oan | ˈekskʌlpeɪt
    extemporaneous | ứng khẩu | ɪkˌstempəˈreɪniəs
    fastidious | khó tính | fæˈstɪdiəs
    gregarious | thích giao du | ɡrɪˈɡeəriəs
    idiosyncrasy | tính khí riêng | ˌɪdiəˈsɪŋkrəsi
    ignominious | nhục nhã | ˌɪɡnəˈmɪniəs
    imperturbable | bình thản | ˌɪmpəˈtɜːbəbl
    impetuous | hấp tấp | ɪmˈpetʃuəs
    incontrovertible | không thể chối cãi | ˌɪnkɒntrəˈvɜːtəbl
    indefatigable | không biết mệt mỏi | ˌɪndɪˈfætɪɡəbl
    ineffable | không tả xiết | ɪnˈefəbl
    inexorable | không lay chuyển | ɪnˈeksərəbl
    insouciant | vô tư lự | ɪnˈsuːsiənt
    intransigent | không khoan nhượng | ɪnˈtrænsɪdʒənt
    juxtaposition | sự đặt cạnh nhau | ˌdʒʌkstəpəˈzɪʃn
    labyrinthine | rối như mê cung | ˌlæbəˈrɪnθaɪn
    loquacious | nói nhiều | ləˈkweɪʃəs
    magnanimous | hào hiệp | mæɡˈnænɪməs
    mellifluous | êm tai | məˈlɪfluəs
    munificent | rộng rãi | mjuːˈnɪfɪsnt
    nonchalant | thờ ơ | ˈnɒnʃələnt
    obfuscate | làm rối | ˈɒbfʌskeɪt
    obsequious | khúm núm | əbˈsiːkwiəs
    omnipotent | toàn năng | ɒmˈnɪpətənt
    onomatopoeia | từ tượng thanh | ˌɒnəˌmætəˈpiːə
    ostentatious | phô trương | ˌɒstenˈteɪʃəs
    palimpsest | bản viết đè | ˈpælɪmpsest
    paradoxical | nghịch lý | ˌpærəˈdɒksɪkl
    perfunctory | qua loa | pəˈfʌŋktəri
    perspicacious | sáng suốt | ˌpɜːspɪˈkeɪʃəs
    precipitous | dốc đứng | prɪˈsɪpɪtəs
    propensity | khuynh hướng | prəˈpensəti
    quintessential | tinh túy | ˌkwɪntɪˈsenʃl
    recalcitrant | cứng đầu | rɪˈkælsɪtrənt
    sagacious | thông thái | səˈɡeɪʃəs
    serendipity | sự tình cờ may mắn | ˌserənˈdɪpəti
    surreptitious | lén lút | ˌsʌrəpˈtɪʃəs
    ubiquitous | có mặt khắp nơi | juːˈbɪkwɪtəs
    unequivocal | rõ ràng dứt khoát | ˌʌnɪˈkwɪvəkl
    verisimilitude | tính chân thực | ˌverɪsɪˈmɪlɪtjuːd
    vicissitude | sự thăng trầm | vɪˈsɪsɪtjuːd
    zealous | nhiệt tình | ˈzeləs
  `),
};
