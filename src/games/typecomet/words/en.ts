/**
 * English word list for Keystroke Comet, grouped by approximate CEFR level (A1 -> C2).
 * Curated for this game: family-friendly, lowercase a–z only. The hand-picked words come first in
 * each level, followed by the full headword lists: CEFR-J Wordlist v1.5 (A1–B2, Tono Lab, TUFS)
 * and the Octanove Vocabulary Profile (C1–C2, CC BY-SA 4.0); single a–z words only, British
 * spelling where a headword has variants. IPA from Wiktionary (CC BY-SA, UK/RP only).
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
    about | khoảng, về | əˈbaʊt
    above | ở trên | əˈbʌv
    action | hành động | ˈækʃən
    activity | hoạt động | ækˈtɪvɪti
    actor | nam diễn viên | ˈæktəː
    add | thêm, cộng | æd
    address | địa chỉ | əˈdres
    aeroplane | máy bay | ˈeərəpleɪn
    afraid | sợ, sợ hãi
    after | sau, sau khi | ˈɑːftə
    afternoon | buổi chiều | ˌɑːftəˈnuːn
    again | lại, lần nữa | əˈɡen
    age | tuổi | eɪdʒ
    ago | trước đây | əˈɡəʊ
    agree | đồng ý | əˈɡriː
    airport | sân bay | ˈeəpɔːt
    album | album, tập ảnh | ˈælbəm
    all | tất cả | ɔːl
    almost | hầu như, gần như | ˈɔːlməʊst
    alone | một mình | əˈləʊn
    along | dọc theo | əˈlɒŋ
    already | đã, rồi | ɔːlˈredi
    also | cũng | ˈɔːlsəʊ
    always | luôn luôn | ˈɔːlweɪz
    and | và | ænd
    angry | tức giận | ˈæŋɡri
    animal | động vật | ˈænɪməl
    another | một ... khác | əˈnʌðə
    answer | câu trả lời | ˈɑːnsə
    any | bất kỳ | eni
    anybody | bất kỳ ai | ˈenibɒdi
    anyone | bất kỳ ai
    anything | bất cứ thứ gì | ˈenɪθɪŋ
    apple | quả táo | ˈæpəl
    apron | tạp dề
    are | là (thì) | ə
    around | xung quanh | əˈraʊnd
    arrive | đến nơi | əˈraɪv
    article | bài báo | ˈɑːtɪkl
    as | như, là | əz
    ask | hỏi | ɑːsk
    at | ở, tại
    aunt | cô, dì | ɑːnt
    awake | thức, tỉnh táo
    away | xa, đi xa | əˈweɪ
    baby | em bé | ˈbeɪbi
    back | trở lại, phía sau | bæk
    bad | xấu, tệ | bæd
    banana | quả chuối | bəˈnɑːnə
    band | ban nhạc | bænd
    bank | ngân hàng | bæŋk
    bar | quán bar, thanh | bɑː
    baseball | bóng chày | ˈbeɪsbɔːl
    basketball | bóng rổ | ˈbɑːskɪtbɔːl
    bat | gậy bóng chày | bæt
    bath | sự tắm, bồn tắm | bɑːθ
    bathroom | phòng tắm | ˈbɑːθrʊm
    be | là, thì
    bean | hạt đậu | bin
    bear | con gấu | beə
    beautiful | đẹp | ˈbjuːtɪfəl
    because | bởi vì | bɪkəz
    become | trở thành
    bedroom | phòng ngủ | ˈbedruːm
    bee | con ong | biː
    beef | thịt bò | biːf
    before | trước, trước khi | bɪˈfɔː
    begin | bắt đầu | bɪˈɡɪn
    behind | phía sau | bɪˈhaɪnd
    believe | tin tưởng | bɪˈliːv
    bell | cái chuông | bel
    below | ở dưới | bɪˈləʊ
    beside | bên cạnh | bɪˈsaɪd
    best | tốt nhất | best
    better | tốt hơn
    between | ở giữa | bɪˈtwiːn
    bicycle | xe đạp
    birth | sự ra đời | bɜːθ
    birthday | sinh nhật | ˈbɜːθdei
    biscuit | bánh quy
    black | màu đen | blæk
    blank | trống, để trống | blænk
    block | khối, tảng | blɒk
    blow | thổi | bləʊ
    board | tấm bảng, bảng | bɔːd
    bone | xương | bəʊn
    bookstore | hiệu sách | ˈbʊkstɔː
    boring | chán, nhàm chán | ˈbɔːrɪŋ
    borrow | mượn, vay | ˈbɒrəʊ
    both | cả hai | bəʊθ
    bottom | đáy, phần dưới | ˈbɒtəm
    bowl | cái bát | bəʊl
    boyfriend | bạn trai
    brain | bộ não | breɪn
    break | làm vỡ, phá vỡ | breɪk
    breakfast | bữa sáng | ˈbreɪkˌfɑːst
    breathe | thở | briːð
    bright | sáng, rực rỡ | braɪt
    bring | mang đến
    broken | bị vỡ, hỏng | brəʊkn
    brown | màu nâu | braʊn
    brush | bàn chải, cọ | brʌʃ
    bucket | cái xô | ˈbʌkɪt
    build | xây dựng | bɪld
    building | tòa nhà | ˈbɪldɪŋ
    burger | bánh burger | ˈbɜːɡə
    busy | bận rộn | ˈbɪzi
    but | nhưng
    butter | bơ | ˈbʌtə
    butterfly | con bướm
    button | cái nút, cúc áo | ˈbʌtən
    buy | mua | baɪ
    by | bởi, bằng, gần | baɪ
    bye | tạm biệt
    cafe | quán cà phê | ˈkæfeɪ
    call | cuộc gọi, tiếng gọi | kɔːl
    camp | trại
    can | có thể | kæn
    candy | kẹo | ˈkændi
    cap | mũ lưỡi trai | kæp
    card | thẻ, thiệp
    care | sự chăm sóc | keə
    carefully | cẩn thận | ˈkeːfli
    carry | mang, xách | ˈkæri
    cartoon | phim hoạt hình | kɑːˈtuːn
    case | trường hợp | keɪs
    catch | bắt, chộp lấy | kætʃ
    celebration | lễ kỷ niệm | ˌselɪˈbreɪʃən
    change | sự thay đổi | tʃeɪndʒ
    check | sự kiểm tra | tʃek
    chicken | gà, thịt gà | ˈtʃɪkɪn
    child | đứa trẻ | tʃaɪld
    chocolate | sô-cô-la | ˈtʃɒklət
    choose | chọn | tʃuːz
    church | nhà thờ | tʃɜːtʃ
    cinema | rạp chiếu phim | ˈsɪnɪmə
    class | lớp học | klɑːs
    classmate | bạn cùng lớp | ˈklɑːsmeɪt
    classroom | phòng học | ˈklɑːsrʊm
    clean | sạch sẽ | kliːn
    clever | thông minh | ˈklevə
    climb | leo, trèo | klaɪm
    clock | đồng hồ | klɒk
    close | gần | kləʊz
    closed | đóng cửa | kləʊzd
    cloth | vải | klɒθ
    clothes | quần áo | kləʊz
    cloudy | nhiều mây | ˈklaʊdiː
    club | câu lạc bộ | klʌb
    coach | huấn luyện viên | kəʊtʃ
    code | mã, mật mã | kəʊd
    coke | nước cola | kəʊk
    collection | bộ sưu tập | kəˈlekʃən
    college | trường cao đẳng | ˈkɒlɪdʒ
    colour | màu sắc
    come | đến | kʌm
    computer | máy tính | kəmˈpjuːtə
    concert | buổi hòa nhạc | kənˈsɜːt
    contest | cuộc thi | ˈkɒntest
    conversation | cuộc trò chuyện | ˌkɒnvəˈseɪʃn
    cookie | bánh quy
    cool | mát mẻ, ngầu | kuːl
    cop | cảnh sát | kɒp
    copy | bản sao | ˈkɒpi
    corn | ngô, bắp | kɔːn
    correct | đúng, chính xác | kəˈrekt
    couch | ghế sofa dài | kaʊtʃ
    could | có thể (quá khứ)
    course | khóa học | kɔːs
    cover | bìa, nắp, che phủ | ˈkʌvə
    cream | kem | kriːm
    cry | khóc | kraɪ
    cut | cắt | kʌt
    cute | dễ thương | kjuːt
    dad | bố, ba | dæd
    daddy | bố, ba | ˈdædi
    dancing | khiêu vũ, nhảy múa
    dark | tối | dɑːk
    date | ngày tháng, cuộc hẹn | deɪt
    daughter | con gái | ˈdɔːtə
    dear | thân mến | dɪə
    delicious | ngon | dɪˈlɪʃəs
    design | thiết kế | dɪˈzaɪn
    dictionary | từ điển | ˈdɪkʃənəri
    did | đã làm | dɪd
    difference | sự khác biệt | ˈdɪfrəns
    different | khác nhau | ˈdɪfərənt
    difficult | khó khăn | ˈdɪfɪkəlt
    dig | đào | dɪɡ
    dirty | bẩn | ˈdɜːti
    discuss | thảo luận | dɪˈskʌs
    dish | đĩa, món ăn | dɪʃ
    do | làm | dəʊ
    does | làm (ngôi thứ ba) | dəʊz
    doing | đang làm
    doll | búp bê | dɒl
    dollar | đô la | ˈdɒlə
    down | xuống | daʊn
    drama | kịch, phim truyền hình | ˈdrɑːmə
    draw | vẽ | drɔː
    dress | váy đầm | dres
    drink | đồ uống | drɪŋk
    drive | lái xe | draɪv
    driver | tài xế | ˈdraɪvə
    drop | rơi, thả | drɒp
    drum | cái trống
    dry | khô | draɪ
    due | đến hạn | djuː
    each | mỗi | iːtʃ
    early | sớm | ˈɜːli
    easy | dễ
    eight | tám | eɪt
    eighteen | mười tám | ˈeɪtiːn
    eighty | tám mươi | ˈeɪti
    either | cũng không, hoặc | ˈaɪðə
    elementary | sơ cấp, cơ bản | ˌelɪˈmentəri
    eleven | mười một | ɪˈlevən
    else | khác nữa | els
    email | thư điện tử | ˈiːmeɪl
    end | kết thúc, phần cuối
    engineer | kỹ sư | ˌenʒɪˈnɪə
    enjoy | thích thú, tận hưởng | enˈdʒɔɪ
    event | sự kiện | ɪˈvent
    every | mọi, mỗi | ˈevri
    everybody | mọi người | ˈevribɒdi
    everyday | hằng ngày | ˈevriˌdeɪ
    everyone | mọi người | ˈevriːwʌn
    everything | mọi thứ
    everywhere | khắp nơi | ˈevriweə
    example | ví dụ | ɪɡˈzɑːmpəl
    excellent | xuất sắc | ˈeksələnt
    exciting | thú vị, hào hứng | ɪkˈsʌɪtɪŋ
    excuse | lời xin lỗi, lý do | ɪkˈskjuːz
    exercise | tập thể dục | ˈeksəsaɪz
    expensive | đắt
    fair | công bằng | feə
    fairy | tiên nữ | ˈfeəri
    false | sai | fɔːls
    family | gia đình | ˈfæmli
    famous | nổi tiếng | ˈfeɪməs
    fan | người hâm mộ, quạt | fæn
    farmer | nông dân | ˈfɑːmə
    fast | nhanh | fɑːst
    fat | béo, mập | fæt
    father | cha, bố | ˈfɑːðə
    favourite | yêu thích | ˈfeɪvrɪt
    feed | cho ăn | fiːd
    feel | cảm thấy | fiːl
    feeling | cảm giác
    fever | cơn sốt | ˈfiːvə
    field | cánh đồng | fild
    fifteen | mười lăm | ˈfɪftiːn
    fifty | năm mươi | ˈfɪfti
    fight | cuộc chiến, đánh nhau | faɪt
    file | tập tin, hồ sơ | faɪl
    fill | làm đầy | fɪl
    find | tìm thấy | faɪnd
    fine | tốt, khỏe | faɪn
    finish | kết thúc, hoàn thành | ˈfɪnɪʃ
    fire | lửa | faɪə
    first | đầu tiên, thứ nhất | fɜːst
    fishing | câu cá | ˈfɪʃɪŋ
    flat | căn hộ | flæt
    floor | sàn nhà, tầng | flɔː
    flower | bông hoa | flaʊə
    fly | bay | flaɪ
    focus | tập trung | ˈfəʊkəs
    foggy | có sương mù | ˈfɒɡi
    following | tiếp theo | ˈfɒləʊɪŋ
    football | bóng đá | ˈfʊtbɔːl
    for | cho, để | fɔː
    foreign | nước ngoài | ˈfɒrɪn
    foreigner | người nước ngoài | ˈfɒrɪnə
    forget | quên | fəˈɡet
    form | mẫu đơn, hình thức | fɔːm
    forty | bốn mươi | ˈfɔːti
    four | bốn | fɔː
    fourteen | mười bốn | ˈfɔːtiːn
    free | miễn phí, rảnh | friː
    friend | bạn bè | frend
    from | từ | frɒm
    front | phía trước | frʌnt
    fruit | trái cây | fruːt
    full | đầy, no
    fun | vui | fʌn
    funny | buồn cười | ˈfʌni
    future | tương lai | ˈfjuːtʃəː
    garbage | rác | ˈɡɑːbɪdʒ
    get | nhận được, lấy | ɡet
    ghost | con ma | ɡəʊst
    girlfriend | bạn gái | ˈɡɜːlfrend
    give | cho, tặng | ɡɪv
    glad | vui mừng | ɡlæd
    glass | ly, thủy tinh | ɡlɑːs
    glasses | kính mắt | ˈɡlɑːsɪz
    go | đi | ɡəʊ
    goal | mục tiêu, bàn thắng | ɡəʊl
    gold | vàng | ɡəʊld
    grade | điểm số, lớp | ɡreɪd
    grammar | ngữ pháp | ˈɡræmə
    grandfather | ông | ˈɡrændˌfɑːðə
    grandma | bà | ˈɡrænmɑː
    grandmother | bà | ˈɡrænˌmʌðə
    grandpa | ông | ˈɡræmpɑː
    grandparent | ông bà
    grape | quả nho | ɡreɪp
    grass | cỏ
    great | tuyệt vời | ɡreɪt
    greet | chào hỏi | ɡriːt
    grey | màu xám | ɡreɪ
    ground | mặt đất | ɡraʊnd
    group | nhóm | ɡruːp
    grow | lớn lên, trồng | ɡrəʊ
    guess | đoán | ɡes
    guest | khách | ɡest
    guy | anh chàng | ɡaɪ
    habit | thói quen | ˈhæbɪt
    had | đã có | hæd
    hair | tóc | heə
    haircut | kiểu tóc, cắt tóc | ˈheəkʌt
    half | một nửa | hɑːf
    hall | hội trường, sảnh | hɔːl
    hamburger | bánh hamburger | ˈhæmˌbɜːɡə
    handsome | đẹp trai | ˈhænsəm
    happen | xảy ra | ˈhæpən
    hard | cứng, khó | hɑːd
    has | có (ngôi thứ ba)
    have | có | hæv
    he | anh ấy, ông ấy | hiː
    head | cái đầu | hed
    headache | chứng đau đầu | ˈhedeɪk
    health | sức khỏe | helθ
    healthy | khỏe mạnh | ˈhelθi
    hear | nghe thấy | hɪə
    heart | trái tim | hɑːt
    heavy | nặng | ˈhevi
    hello | xin chào | həˈləʊ
    help | giúp đỡ | help
    her | của cô ấy | hɜː
    here | ở đây | hɪə
    hers | của cô ấy | hɜːz
    hi | chào
    hide | trốn, giấu
    high | cao | haɪ
    hill | ngọn đồi | hɪl
    him | anh ấy, ông ấy | hɪm
    his | của anh ấy
    hobby | sở thích | ˈhɒbi
    hold | giữ, cầm | həʊld
    hole | cái lỗ | həʊl
    hometown | quê hương
    homework | bài tập về nhà | ˈhəʊmˌwɜːk
    hope | hy vọng | həʊp
    hospital | bệnh viện | ˈhɒspɪtl
    hotel | khách sạn | həʊˈtel
    hour | giờ, tiếng | aʊə
    how | như thế nào | haʊ
    hungry | đói | ˈhʌŋɡri
    hurry | sự vội vàng | ˈhʌri
    hurt | làm đau | hɜːt
    husband | chồng
    idea | ý tưởng | aɪˈdɪə
    ideal | lý tưởng | aɪˈdɪəl
    if | nếu | ɪf
    important | quan trọng | ɪmˈpɔːtənt
    in | trong | ən
    information | thông tin | ˌɪnfəˈmeɪʃn
    inside | bên trong | ˈɪnsaɪd
    interested | quan tâm | ˈɪntrestɪd
    interesting | thú vị | ˈɪntrəstɪŋ
    internet | mạng internet | ˈɪntəˌnet
    interviewer | người phỏng vấn | ˈɪntəvjuːə
    into | vào trong | ˈɪntuː
    introduce | giới thiệu | ˌɪntrəˈdʒuːs
    is | là (thì)
    it | nó | ɪt
    item | món đồ, mục | ˈaɪtəm
    its | của nó
    jeans | quần jeans | dʒiːnz
    jet | máy bay phản lực | dʒet
    jewellery | trang sức
    job | công việc | dʒɒb
    join | tham gia | dʒɔɪn
    judge | đánh giá, thẩm phán | dʒʌdʒ
    jump | nhảy | dʒʌmp
    just | chỉ, vừa mới | dʒʌst
    keep | giữ | kiːp
    kick | đá | kɪk
    kid | đứa trẻ | kɪd
    kill | giết | kɪl
    kind | loại, tốt bụng | kaɪnd
    king | nhà vua | kɪŋɡ
    kiss | nụ hôn | kɪs
    knee | đầu gối | niː
    knife | con dao | naɪf
    know | biết | nəʊ
    lady | quý bà | ˈleɪdi
    large | lớn | lɑːdʒ
    late | muộn | leɪt
    later | sau này | ˈleɪtə
    laugh | cười | lɑːf
    lazy | lười biếng | ˈleɪzi
    leader | người lãnh đạo | ˈliːdə
    leaf | chiếc lá | liːf
    learn | học | lɜːn
    leave | rời đi | liːv
    left | bên trái | left
    lesson | bài học | ˈlesən
    let | để, cho phép | let
    life | cuộc sống
    light | ánh sáng, nhẹ | laɪt
    like | giống, thích
    lily | hoa huệ tây | ˈlɪli
    line | đường kẻ, hàng | laɪn
    list | danh sách | lɪst
    listen | lắng nghe | ˈlɪsən
    little | nhỏ, bé
    live | sống
    living | đang sống | ˈlɪvɪŋ
    lonely | cô đơn | ˈləʊnli
    long | dài | lɒŋ
    look | cái nhìn
    lot | nhiều | lɒt
    love | tình yêu | lʌv
    lovely | đáng yêu | ˈlʌvli
    luck | may mắn | lʌk
    lucky | may mắn | ˈlʌki
    mail | thư | meɪl
    make | làm, tạo ra
    man | người đàn ông | mæn
    many | nhiều | ˈmeni
    map | bản đồ | mæp
    match | trận đấu, que diêm | mætʃ
    math | môn toán | mɑːθ
    matter | vấn đề | ˈmætə
    may | có thể | meɪ
    maybe | có lẽ
    me | tôi | miː
    meal | bữa ăn | miːl
    mean | có nghĩa là | miːn
    meat | thịt
    meet | gặp | miːt
    meeting | cuộc họp | ˈmiːtɪŋ
    memory | ký ức, bộ nhớ | ˈmeməri
    merry | vui vẻ | ˈmeri
    middle | ở giữa | mɪdl
    mind | tâm trí | maɪnd
    mine | của tôi
    miss | nhớ, lỡ | mɪs
    mobile | di động | ˈməʊbaɪl
    mom | mẹ | mɒm
    moment | khoảnh khắc | ˈməʊmənt
    mommy | mẹ | ˈmɒmi
    money | tiền | ˈmʌni
    month | tháng
    more | nhiều hơn | mɔː
    most | nhiều nhất | məʊst
    mother | mẹ | ˈmʌðə
    mouse | con chuột | maʊs
    mouth | cái miệng
    move | di chuyển | muːv
    movie | bộ phim | ˈmuːvi
    much | nhiều | mʌtʃ
    mum | mẹ
    musician | nhạc sĩ | mjuˈzɪʃən
    must | phải | məst
    my | của tôi
    nationality | quốc tịch | ˌnæʃəˈnælɪti
    near | gần | nɪə
    neck | cái cổ | nek
    need | cần | niːd
    never | không bao giờ | ˈnevə
    new | mới | njuː
    news | tin tức | njuːz
    newspaper | tờ báo | ˈnjuːsˌpeɪpə
    nice | tốt, dễ chịu | naɪs
    night | ban đêm | naɪt
    nine | chín | naɪn
    nineteen | mười chín | ˈnaɪntiːn
    ninety | chín mươi | ˈnaɪnti
    no | không | nəʊ
    noise | tiếng ồn | noɪz
    not | không | nɒt
    note | ghi chú | nəʊt
    nothing | không có gì | ˈnʌθɪŋ
    now | bây giờ | naʊ
    nurse | y tá | nɜːs
    of | của | ɒv
    off | tắt, rời khỏi | ɒf
    officer | sĩ quan, viên chức | ˈɒfɪsə
    often | thường xuyên | ˈɒfən
    okay | được, ổn
    old | già, cũ | əʊld
    on | trên, bật | ɒn
    once | một lần | wʌns
    one | một | wʌn
    only | duy nhất, chỉ | ˈəʊnli
    open | mở | ˈəʊpən
    opera | nhạc kịch opera | ˈɒpərə
    or | hoặc | ə
    order | đơn hàng, thứ tự | ˈɔːdə
    other | khác | ˈʌðə
    our | của chúng ta | aʊə
    ours | của chúng ta | aʊəz
    out | ra ngoài | uːt
    outside | bên ngoài
    over | phía trên, qua | ˈəʊvə
    own | của riêng mình | əʊn
    owner | chủ sở hữu | ˈəʊnə
    page | trang | peɪdʒ
    paint | sơn, thuốc vẽ
    pair | cặp, đôi | peə
    palace | cung điện | ˈpælɪs
    pants | quần dài | pænts
    paper | giấy | ˈpeɪpə
    paragraph | đoạn văn | ˈpærəɡrɑːf
    pardon | xin lỗi, tha thứ | pɑːdn
    parent | cha mẹ | ˈpeərənt
    partner | đối tác, bạn đồng hành | ˈpɑːtnə
    party | bữa tiệc | ˈpɑːti
    past | quá khứ | pɑːst
    pay | tiền lương, trả tiền | peɪ
    peace | hòa bình | piːs
    pencil | bút chì | ˈpensɪl
    people | mọi người | ˈpiːpəl
    period | giai đoạn, kỳ | ˈpɪəriəd
    person | người | ˈpɜːsən
    personal | cá nhân | ˈpɜːsənəl
    pet | thú cưng | pet
    phone | điện thoại | fəʊn
    photo | bức ảnh | ˈfəʊtəʊ
    piano | đàn piano | piˈɑːnəʊ
    pick | chọn, hái | pɪk
    picture | bức tranh | ˈpɪktʃə
    piece | mảnh, miếng | piːs
    pizza | bánh pizza | ˈpiːtsə
    place | nơi chốn | pleɪs
    plan | kế hoạch | plæn
    plane | máy bay | pleɪn
    play | chơi, vở kịch
    player | người chơi | pleɪə
    please | làm ơn | pliːz
    pleasure | niềm vui | ˈpleʒə
    pm | buổi chiều tối
    poem | bài thơ | pəʊɪm
    point | điểm
    pollution | ô nhiễm | pəˈljuːʃən
    pool | hồ bơi | puːl
    poor | nghèo | pɔː
    pop | nhạc pop | pɒp
    post | bài đăng, bưu điện | pəʊst
    poster | áp phích
    potato | khoai tây
    pray | cầu nguyện | preɪ
    present | món quà, hiện tại | ˈprezənt
    pretty | xinh đẹp | ˈprɪti
    price | giá cả | praɪs
    prince | hoàng tử | prɪns
    princess | công chúa | prɪnˈses
    problem | vấn đề | ˈprɒbləm
    purple | màu tím | pɜːpl
    push | đẩy
    put | đặt, để | pʊt
    quarter | một phần tư | ˈkɔːtə
    quickly | nhanh chóng | ˈkwɪkli
    quiet | yên tĩnh | kwaɪət
    radio | đài phát thanh | ˈreɪdiˌəʊ
    rainy | có mưa | ˈreɪni
    rat | con chuột cống | ræt
    read | đọc | red
    reader | người đọc | ˈriːdə
    reading | việc đọc | ˈriːdɪŋ
    ready | sẵn sàng | ˈredi
    real | thật | riːl
    really | thực sự | ˈrɪəli
    reason | lý do | ˈriːzən
    remember | nhớ | rɪˈmembə
    repeat | lặp lại | rɪˈpiːt
    reporter | phóng viên | rɪˈpɔːtə
    restaurant | nhà hàng | ˈrestrɒnt
    result | kết quả | rɪˈzʌlt
    review | bài đánh giá, ôn tập | rɪˈvjuː
    ribbon | dải ruy băng | ˈrɪbən
    rice | gạo, cơm | raɪs
    rich | giàu | rɪtʃ
    ride | chuyến đi, cưỡi | raɪd
    right | đúng, bên phải | raɪt
    role | vai trò | rəʊl
    rose | hoa hồng | rəʊz
    row | hàng | rəʊ
    rude | thô lỗ | ruːd
    rule | quy tắc | ruːl
    ruler | cây thước | ˈruːlə
    sad | buồn
    sailor | thủy thủ | ˈseɪlə
    sale | sự bán, giảm giá | seːl
    same | giống nhau | seɪm
    save | cứu, tiết kiệm | seɪv
    saw | cái cưa | sɔː
    say | nói | seɪ
    scientist | nhà khoa học | ˈsaɪəntɪst
    seat | chỗ ngồi | siːt
    second | thứ hai | ˈsekənd
    section | phần | ˈsekʃən
    see | nhìn thấy | siː
    self | bản thân
    sell | bán | sel
    sentence | câu
    set | đặt, bộ | set
    seven | bảy | ˈsevən
    seventeen | mười bảy | ˈsevəntiːn
    seventy | bảy mươi
    shake | lắc | ʃeɪk
    share | chia sẻ | ʃeə
    she | cô ấy, bà ấy | ʃiː
    sheep | con cừu | ʃiːp
    shelf | cái kệ | ʃelf
    ship | con tàu | ʃɪp
    shirt | áo sơ mi | ʃɜːt
    shopping | mua sắm | ˈʃɒpɪŋ
    short | ngắn, thấp | ʃɔːt
    should | nên
    show | cho xem, trình diễn | ʃəʊ
    shower | vòi hoa sen | ʃəʊə
    shy | nhút nhát | ʃaɪ
    sick | ốm, bệnh | sɪk
    side | bên, cạnh
    sight | thị lực, cảnh tượng | saɪt
    sign | dấu hiệu, biển hiệu | saɪn
    singer | ca sĩ | ˈsɪŋə
    sir | ngài, ông | sɜː
    sit | ngồi | sɪt
    site | địa điểm, trang web | saɪt
    six | sáu
    sixteen | mười sáu | ˈsɪkstiːn
    sixty | sáu mươi | ˈsɪksti
    size | kích cỡ | saɪz
    skill | kỹ năng | skɪl
    skirt | chân váy | skɜːt
    sleep | ngủ
    slow | chậm | sləʊ
    smart | thông minh | smɑːt
    smell | mùi | smel
    smile | nụ cười | smaɪl
    smith | thợ rèn | smɪθ
    smoke | khói | sməʊk
    smoking | hút thuốc | ˈsməʊkɪŋ
    snake | con rắn | sneɪk
    snowy | có tuyết | snəʊi
    so | vì vậy | səʊ
    soccer | bóng đá | ˈsɒkə
    social | xã hội | ˈsəʊʃəl
    sofa | ghế sofa | ˈsəʊfə
    solve | giải quyết | sɒlv
    some | một vài | sʌm
    someone | ai đó | ˈsʌmwʌn
    something | thứ gì đó
    son | con trai
    song | bài hát | sɒŋ
    soon | sớm, chẳng bao lâu | suːn
    sorry | xin lỗi | ˈsɒri
    soup | món súp | suːp
    speak | nói | spiːk
    special | đặc biệt | ˈspeʃəl
    speech | bài phát biểu
    spell | đánh vần | spel
    spend | tiêu, dành | spend
    sport | thể thao | spɔːt
    spot | đốm, vết | spɒt
    spring | mùa xuân | sprɪŋ
    spy | gián điệp | spaɪ
    stage | sân khấu | steɪdʒ
    stand | đứng | stænd
    star | ngôi sao | stɑː
    start | bắt đầu | stɑːt
    stay | ở lại
    step | bước chân | step
    still | vẫn, yên tĩnh | stɪl
    stone | hòn đá | stəʊn
    stop | dừng lại | stɒp
    store | cửa hàng | stɔː
    story | câu chuyện | ˈstɔːri
    straight | thẳng
    strange | lạ, kỳ lạ | streɪndʒ
    street | đường phố | striːt
    strict | nghiêm khắc | strɪkt
    strong | mạnh | strɒŋ
    student | học sinh, sinh viên
    study | học, nghiên cứu | ˈstʌdi
    subject | môn học, chủ đề | ˈsʌbdʒɪkt
    subway | tàu điện ngầm | ˈsʌbˌweɪ
    successful | thành công | səkˈsesfəl
    sugar | đường | ˈʃʊɡə
    suggestion | gợi ý | səˈdʒestʃən
    sum | tổng, số tiền | sʌm
    sunny | có nắng | ˈsʌni
    sunshine | ánh nắng | ˈsʌnʃaɪn
    super | siêu, tuyệt vời | ˈsuːpə
    supermarket | siêu thị | ˌsuːpəˈmɑːkɪt
    sure | chắc chắn | ʃɔː
    surf | lướt sóng | sɜːf
    survey | cuộc khảo sát | ˈsɜːveɪ
    sweet | ngọt | swiːt
    swimming | bơi lội | ˈswɪmɪŋ
    take | lấy, cầm
    talk | nói chuyện | tɔːk
    tall | cao | tɔːl
    taxi | xe taxi | ˈtæksi
    teach | dạy | tiːtʃ
    teacher | giáo viên | ˈtiːtʃəː
    team | đội, nhóm | tiːm
    technology | công nghệ | tekˈnɒlədʒi
    telephone | điện thoại | ˈtelɪfəʊn
    television | tivi | ˈtelɪˌvɪʒən
    tell | kể, bảo
    temple | ngôi đền
    ten | mười | ten
    tennis | quần vợt | ˈtenɪs
    terrible | kinh khủng | ˈterəbəl
    test | bài kiểm tra | test
    than | hơn
    thank | cảm ơn | θæŋk
    thanks | lời cảm ơn | fæŋks
    that | rằng, đó | ðət
    the | cái, con (mạo từ) | ðə
    theatre | nhà hát
    their | của họ | ðeə
    them | họ, chúng
    then | sau đó, lúc đó | ðen
    there | ở đó | ðə
    these | những cái này | ðiːz
    they | họ, chúng nó | ðeɪ
    thick | dày | θɪk
    thin | mỏng, gầy
    thing | đồ vật, điều | θɪŋ
    think | nghĩ | θɪŋk
    thirteen | mười ba | ˌθɜːˈtiːn
    thirty | ba mươi | ˈθɜːti
    this | cái này | ðɪs
    those | những cái đó | ðəʊz
    three | ba | θriː
    through | xuyên qua | θruː
    throw | ném | θrəʊ
    tight | chặt, chật | taɪt
    time | thời gian | taɪm
    tired | mệt | taɪəd
    to | đến, để
    today | hôm nay | tʊˈdeɪ
    together | cùng nhau | tʊˈɡeðə
    toilet | nhà vệ sinh | ˈtɔɪlət
    tomorrow | ngày mai | təˈmɒrəʊ
    tonight | tối nay
    too | quá, cũng | tuː
    tool | dụng cụ
    tooth | cái răng | tuːθ
    top | đỉnh, phía trên | tɒp
    topic | chủ đề | ˈtɒpɪk
    touch | chạm, sờ
    towel | khăn tắm | taʊəl
    tower | tòa tháp | taʊə
    town | thị trấn | taʊn
    toy | đồ chơi | tɔɪ
    train | tàu hỏa | treɪn
    travel | du lịch | ˈtrævəl
    trip | chuyến đi | trɪp
    trousers | quần dài | ˈtraʊzəz
    truck | xe tải | trʌk
    true | đúng, thật | truː
    try | thử, cố gắng
    tube | ống | tʃuːb
    turkey | gà tây | ˈtɜːki
    turn | rẽ, lượt | tɜːn
    twelve | mười hai | twelv
    twenty | hai mươi | ˈtwenti
    two | hai | tu
    type | loại, kiểu | taɪp
    ugly | xấu xí | ˈʌɡli
    under | dưới | ˈʌndə
    underline | gạch chân | ˈʌndəˌlaɪn
    until | cho đến khi | ʌnˈtɪl
    up | lên | ʌp
    us | chúng ta | əs
    use | sử dụng | juːs
    usually | thường thường | ˈjuːʒʊəli
    vase | bình hoa | vɑːz
    vegetable | rau | ˈvedʒtəbəl
    very | rất | ˈveri
    video | video | ˈvɪdiəʊ
    visit | chuyến thăm | ˈvɪzɪt
    volleyball | bóng chuyền | ˈvɒlibɔl
    vote | bỏ phiếu | vəʊt
    wait | chờ, đợi
    waiter | bồi bàn nam | ˈweɪtəː
    waitress | bồi bàn nữ | ˈweɪtrɪs
    wake | thức dậy
    walk | đi bộ | wɔːk
    wall | bức tường | wɔːl
    want | muốn | wɒnt
    war | chiến tranh | wɔː
    warm | ấm áp | wɔːm
    was | là (thì, quá khứ) | wəz
    wash | rửa, giặt | wɒʃ
    watch | đồng hồ đeo tay | wɒtʃ
    way | đường, cách | weɪ
    we | chúng tôi, chúng ta | wiː
    wear | mặc, đeo | weə
    weekend | cuối tuần | wiːˈkend
    welcome | chào mừng | ˈwelkəm
    well | tốt, khỏe | wel
    were | là (thì, quá khứ) | wə
    what | cái gì | wɒt
    wheel | bánh xe | wiːl
    when | khi nào
    where | ở đâu | weə
    which | nào, cái nào | wɪtʃ
    white | màu trắng
    who | ai | huː
    whose | của ai | huːz
    why | tại sao
    wife | vợ
    will | sẽ | wɪl
    win | thắng | wɪn
    wind | gió | wɪnd
    wish | điều ước | wɪʃ
    with | với, cùng với | wɪð
    woman | phụ nữ | ˈwʊmən
    wonderful | tuyệt vời | ˈwʌndəfl
    word | từ, chữ | wɜːd
    work | công việc | wɜːk
    worker | công nhân, người lao động | ˈwɜːkə
    world | thế giới | wɜːld
    worry | sự lo lắng | ˈwʌri
    would | sẽ (thì) | wəd
    write | viết | raɪt
    writer | nhà văn | ˈraɪtə
    wrong | sai | rɒŋ
    yard | sân | jɑːd
    year | năm | jɪə
    yes | vâng, có | jes
    yesterday | hôm qua | ˈjestədeɪ
    yet | vẫn chưa, tuy vậy | jet
    you | bạn | ju
    young | trẻ
    your | của bạn | jɔː
    yours | của bạn (đại từ) | jɔːz
    yourself | chính bạn | jəˈself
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
    ability | khả năng | əˈbɪləti
    abroad | ở nước ngoài | əˈbrɔːd
    accept | chấp nhận | əkˈsept
    acceptable | chấp nhận được
    accident | tai nạn | ˈæksɪdənt
    account | tài khoản
    achieve | đạt được | əˈtʃiːv
    across | băng qua, ngang qua | əˈkrɒs
    act | hành động | ækt
    actually | thực ra | ˈækʃʊəli
    addition | phép cộng, sự bổ sung | əˈdɪʃən
    additional | thêm, bổ sung | əˈdɪʃənəl
    adjective | tính từ | ˈædʒɪktɪv
    adjust | điều chỉnh | əˈdʒʌst
    admire | ngưỡng mộ | ədˈmaɪə
    admit | thừa nhận | ədˈmɪt
    adult | người lớn | ˈædʌlt
    advanced | nâng cao, tiên tiến | ədˈvɑːnst
    advantage | lợi thế | ədˈvɑːntɪdʒ
    advertisement | quảng cáo | ədˈvɜːtɪsmənt
    advertising | ngành quảng cáo | ˈædvəˌtaɪzɪŋ
    advice | lời khuyên | ədˈvaɪs
    advise | khuyên | ədˈvaɪz
    affair | sự việc, chuyện | əˈfeə
    against | chống lại | əˈɡenst
    aged | già, lớn tuổi
    agency | đại lý, cơ quan | ˈeɪdʒənsi
    agent | đại lý, điệp viên | ˈeɪdʒənt
    ahead | phía trước | əˈhed
    air | không khí | eə
    aisle | lối đi giữa các dãy ghế | aɪl
    alarm | báo động, chuông báo | əˈlɑːm
    alive | còn sống | əˈlaɪv
    allow | cho phép | əˈlaʊ
    alright | ổn, được rồi | ɔːlˈraɪt
    although | mặc dù | ɔːlˈðəʊ
    among | giữa, trong số | əˈmʌŋ
    amused | thích thú, buồn cười | əˈmjuːzd
    amusement | trò giải trí | əˈmjuzmənt
    ancestor | tổ tiên | ˈænsestə
    angel | thiên thần | ˈeɪndʒəl
    angrily | một cách giận dữ
    ankle | mắt cá chân | ˈæŋkəl
    anniversary | ngày kỷ niệm | ˌænɪˈvɜːsri
    annoy | làm phiền, chọc tức | əˈnoɪ
    annoying | khó chịu, phiền phức | əˈnɔɪɪŋ
    anxious | lo lắng | ˈæŋkʃəs
    anymore | không còn nữa | ˌeniˈmɔː
    anyway | dù sao đi nữa | ˈeniweɪ
    anywhere | bất cứ nơi đâu | ˈenɪweə
    apart | cách xa, riêng ra | əˈpɑːt
    apartment | căn hộ | əˈpɑːtmənt
    apologise | xin lỗi | əˈpɒləˌdʒaɪz
    apparently | có vẻ như | əˈpærəntli
    appear | xuất hiện | əˈpɪə
    appearance | diện mạo, sự xuất hiện | əˈpɪərəns
    apply | nộp đơn, áp dụng | əˈplaɪ
    appointment | cuộc hẹn | əˈpɔɪntment
    appreciate | trân trọng, đánh giá cao | əˈpriːʃieɪt
    appropriate | thích hợp | əˈprəʊprieɪt
    architecture | kiến trúc | ˈɑːkɪˌtektʃə
    area | khu vực | ˈeəriə
    argue | tranh cãi | ˈɑːɡjuː
    argument | cuộc tranh cãi | ˈɑːɡjʊmənt
    armchair | ghế bành | ˈɑːmtʃeə
    armed | có vũ trang | ɑːmd
    artificial | nhân tạo | ˌɑːtɪˈfɪʃəl
    asleep | đang ngủ | əˈsliːp
    assistant | trợ lý | əˈsɪstənt
    association | hiệp hội | əˌsəʊʃiˈeɪʃn
    astronaut | phi hành gia | ˈæstrəˌnɔːt
    athlete | vận động viên | ˈæθliːt
    atom | nguyên tử
    attack | tấn công | əˈtæk
    attempt | nỗ lực, sự thử | əˈtemt
    attention | sự chú ý | əˈtenʃn
    attractive | hấp dẫn | əˈtræktɪv
    audience | khán giả | ˈɔːdiəns
    audio | âm thanh | ˈɔːdiəʊ
    author | tác giả | ˈɔːθə
    automatic | tự động | ˌɔːtəˈmætɪk
    automatically | một cách tự động | ˈɔːtəʊˌmætɪkli
    average | trung bình | ˈævrɪdʒ
    avoid | tránh | əˈvɔɪd
    award | giải thưởng | əˈwɔːd
    awful | tồi tệ, kinh khủng | ˈɔːfʊl
    background | nền, bối cảnh | ˈbækraʊnd
    badly | tệ, nặng | ˈbædli
    badminton | cầu lông | ˈbædmɪntən
    bake | nướng (bằng lò) | beɪk
    balcony | ban công | ˈbælkəni
    banking | ngành ngân hàng | ˈbæŋkɪŋ
    barbecue | tiệc nướng | ˈbɑːbɪˌkjuː
    barber | thợ cắt tóc | ˈbɑːbə
    bargain | món hời | ˈbɑːɡən
    base | cơ sở, căn cứ | beɪs
    basic | cơ bản | ˈbeɪsɪk
    basically | về cơ bản | ˈbeɪsɪkli
    basket | cái giỏ, rổ | ˈbɑːskɪt
    batch | mẻ, đợt | bætʃ
    bay | vịnh | beɪ
    beauty | vẻ đẹp | ˈbjuːti
    been | đã là (thì) | bɪn
    beer | bia | bɪə
    beg | van xin
    beginner | người mới bắt đầu | bɪˈɡɪnə
    beginning | sự bắt đầu | bɪˈɡɪnɪŋ
    behaviour | hành vi
    being | sinh vật, sự tồn tại | ˈbiːɪŋ
    belly | bụng | ˈbeli
    belong | thuộc về | bɪˈlɒŋ
    belt | thắt lưng | belt
    bench | ghế dài | bentʃ
    bend | uốn cong, cúi xuống
    besides | ngoài ra | bɪˈsaɪdz
    beyond | bên kia, vượt quá | bɪˈjɒnd
    bill | hóa đơn | bɪl
    bit | một chút, miếng nhỏ
    bite | cắn | baɪt
    blackboard | bảng đen | ˈblækbɔːd
    blame | đổ lỗi | bleɪm
    blonde | tóc vàng hoe | blɒnd
    blood | máu | blʌd
    bloom | hoa nở | bluːm
    boil | đun sôi | bɔɪl
    boiled | đã luộc | bɔɪld
    bonus | tiền thưởng | ˈbəʊnəs
    bookcase | tủ sách | ˈbʊkˌkeɪs
    bookshelf | giá sách | ˈbʊkˌʃelf
    bookshop | hiệu sách
    bored | chán | bɔːd
    boss | ông chủ, sếp | bɒs
    bother | làm phiền | ˈbɒðə
    brainstorm | động não | ˈbreɪnstɔːm
    brake | phanh | breɪk
    branch | cành cây, chi nhánh | brɑːntʃ
    brand | thương hiệu | brænd
    brave | dũng cảm | breɪv
    breeze | gió nhẹ | briːz
    bride | cô dâu | braɪd
    budget | ngân sách | ˈbʌdʒɪt
    bug | con bọ, lỗi phần mềm | bʌɡ
    bulb | bóng đèn | bʌlb
    burn | đốt cháy, bỏng | bɜːn
    bury | chôn | ˈberi
    bush | bụi cây | bʊʃ
    businessman | doanh nhân | ˈbɪznəsmən
    businesswoman | nữ doanh nhân
    cab | xe taxi | kæb
    cafeteria | căng tin | ˌkæfəˈtɪəriə
    camping | cắm trại | ˈkæmpɪŋ
    campus | khuôn viên trường | ˈkæmpəs
    capital | thủ đô | ˈkæpɪtəl
    carrot | cà rốt | ˈkærət
    cash | tiền mặt | kæʃ
    cassette | băng cassette | kəˈset
    cause | gây ra | kɔːz
    cent | xu | sent
    centimetre | xen-ti-mét | ˈsentɪmiːtə
    centre | trung tâm | ˈsentəː
    cereal | ngũ cốc | ˈsɪərɪəl
    certain | chắc chắn | ˈsɜːtən
    certainly | chắc chắn rồi | ˈsɜːtnli
    chain | dây xích, chuỗi | tʃeɪn
    chairman | chủ tịch | ˈtʃeːmən
    champagne | rượu sâm panh | ʃæmˈpeɪn
    championship | giải vô địch
    chance | cơ hội
    chapter | chương | ˈtʃæptə
    chart | biểu đồ | tʃɑːt
    chat | trò chuyện | tʃæt
    cheap | rẻ | tʃiːp
    cheek | má | tʃiːk
    cheer | cổ vũ, reo hò | tʃɪə
    chef | đầu bếp | ʃef
    chemical | hóa chất | ˈkemɪkəl
    cheque | séc | tʃek
    chess | cờ vua | tʃes
    chest | ngực, rương
    childhood | tuổi thơ | ˈtʃaɪldhʊd
    chilli | ớt | ˈtʃɪli
    chimpanzee | tinh tinh | tʃɪmˈpænzi
    chin | cằm | tʃɪn
    chirp | hót líu lo | tʃɜːp
    choice | sự lựa chọn
    cigarette | thuốc lá | ˈsɪɡəret
    citizen | công dân | ˈsɪtɪzən
    claim | tuyên bố, đòi hỏi | kleɪm
    classic | kinh điển | ˈklæsɪk
    cleaner | người dọn dẹp | ˈkliːnə
    clear | rõ ràng, trong | klɪə
    clearly | rõ ràng | ˈklɪəli
    clerk | nhân viên văn phòng | klɑːk
    click | nhấp chuột | klɪk
    climbing | leo núi
    clone | nhân bản | kləʊn
    clown | chú hề | klaʊn
    clue | manh mối
    coast | bờ biển | kəʊst
    coin | đồng xu
    cola | nước ngọt cola | ˈkəʊlə
    colourful | đầy màu sắc
    column | cột | ˈkɒləm
    comfortable | thoải mái | ˈkʌmftəbəl
    comic | truyện tranh, hài hước | ˈkɒmɪk
    committee | ủy ban | kəˈmɪti
    common | phổ biến | ˈkɒmən
    communicate | giao tiếp | kəˈmjuːnɪkeɪt
    communication | sự giao tiếp | kəˌmjuːnɪˈkeɪʃən
    company | công ty | ˈkʌmpni
    comparative | so sánh hơn | kəmˈpærətɪv
    compare | so sánh | kəmˈpeə
    competition | cuộc thi | ˌkɒmpəˈtɪʃən
    complain | phàn nàn | kəmˈpleɪn
    complaint | lời phàn nàn | kəmˈpleɪnt
    complete | hoàn thành, đầy đủ | kəmˈpliːt
    composer | nhà soạn nhạc | kəmˈpəʊzə
    concentrate | tập trung | ˈkɒnsəntreɪt
    concern | mối lo ngại | kənˈsɜːn
    condition | điều kiện, tình trạng | kənˈdɪʃn
    confuse | làm bối rối | kənˈfjuːz
    confused | bối rối | kənˈfjuːzd
    consider | cân nhắc | kənˈsɪdə
    consist | bao gồm | ˈkɒnsɪst
    contact | liên lạc | ˈkɒntækt
    container | thùng chứa | kənˈteɪnə
    context | ngữ cảnh | ˈkɒntekst
    continent | lục địa | ˈkɒntɪnənt
    continue | tiếp tục | kənˈtɪnjuː
    contrast | sự tương phản | ˈkɒntrɑːst
    control | điều khiển | kənˈtrəʊl
    convenience | sự tiện lợi | kənˈviːnɪəns
    convenient | tiện lợi | kənˈviːniənt
    cooker | bếp nấu | ˈkʊkə
    cooking | việc nấu ăn | ˈkʊkɪŋ
    cooler | thùng giữ lạnh | ˈkuːlə
    correctly | một cách đúng đắn | kəˈrekli
    cost | chi phí | kɒst
    count | đếm | kaʊnt
    country | đất nước | ˈkʌntri
    countryside | vùng nông thôn | ˈkʌntriˌsaɪd
    couple | cặp đôi
    court | tòa án, sân (thể thao) | kɔːt
    crazy | điên rồ | ˈkreɪzi
    create | tạo ra | kriːˈeɪt
    creative | sáng tạo
    creativity | sự sáng tạo | kriːeɪˈtɪvɪti
    creature | sinh vật | ˈkriːtʃə
    credit | tín dụng | ˈkredɪt
    cricket | môn cricket, dế | ˈkrɪkɪt
    crime | tội phạm | kraɪm
    crisp | giòn | krɪsp
    criticise | chỉ trích
    cross | chữ thập, băng qua | krɒs
    crowd | đám đông | kraʊd
    crowded | đông đúc | ˈkraʊdɪd
    crown | vương miện | kraʊn
    cruise | chuyến đi biển bằng tàu | kruːz
    cupboard | tủ bếp | ˈkʌbəd
    curry | món cà ri | ˈkʌri
    curse | lời nguyền | kɜːs
    custom | phong tục | ˈkʌstəm
    cycling | đạp xe | ˈsaɪklɪŋ
    daily | hằng ngày | ˈdeɪli
    dam | đập nước | dæm
    dancer | vũ công | ˈdɑːnsə
    danger | nguy hiểm | ˈdeɪndʒə
    dangerous | nguy hiểm | ˈdeɪnʒrəs
    daylight | ánh sáng ban ngày | ˈdeɪlaɪt
    dead | đã chết
    deal | thỏa thuận
    death | cái chết
    debate | cuộc tranh luận | dɪˈbeɪt
    decide | quyết định | dɪˈsaɪd
    deep | sâu | diːp
    deeply | một cách sâu sắc | ˈdipli
    degree | bằng cấp, mức độ | dɪˈɡriː
    delay | sự chậm trễ | dɪˈleɪ
    depend | phụ thuộc | dɪˈpend
    description | sự mô tả | dɪˈskrɪpʃən
    desert | sa mạc | ˈdezət
    dessert | món tráng miệng | dɪˈzɜːt
    destroy | phá hủy | dɪˈstrɔɪ
    detail | chi tiết | ˈdiːteɪl
    develop | phát triển | dɪˈveləp
    developed | phát triển | dɪˈveləpt
    diary | nhật ký | ˈdaɪri
    die | chết
    diet | chế độ ăn | daɪət
    differently | một cách khác | ˈdɪfərəntli
    difficulty | sự khó khăn | ˈdɪfɪkəlti
    dinosaur | khủng long | ˈdaɪnəsɔː
    direct | trực tiếp | daɪˈrekt
    direction | hướng | dɪˈrekʃən
    director | giám đốc, đạo diễn | dɪˈrektə
    disadvantage | điểm bất lợi | ˌdɪsədˈvɑːntɪdʒ
    disagree | không đồng ý | dɪsəˈɡriː
    disappear | biến mất | dɪsəˈpɪə
    disappointed | thất vọng
    disappointing | đáng thất vọng
    disco | vũ trường | ˈdɪskəʊ
    discover | khám phá | dɪˈskʌvə
    discussion | cuộc thảo luận | dɪˈskʌʃən
    dishonest | không trung thực | dɪˈsɒnɪst
    dislike | không thích | dɪsˈlaɪk
    display | trưng bày, màn hình | dɪsˈpleɪ
    disturb | làm phiền | dɪˈstɜːb
    divide | chia | dɪˈvaɪd
    dizzy | chóng mặt | ˈdɪzi
    done | đã làm xong | dʌn
    double | gấp đôi | ˈdʌbəl
    doubt | sự nghi ngờ | daʊt
    download | tải xuống | ˈdaʊnˌləʊd
    downstairs | tầng dưới | daʊnˈsteəz
    downtown | trung tâm thành phố | ˈdaʊnˌtaʊn
    drawer | ngăn kéo | drɔː
    drawing | bức vẽ | ˈdrɔːɪŋ
    dressed | đã mặc quần áo | drest
    drill | máy khoan | drɪl
    drug | thuốc | drʌɡ
    drugstore | hiệu thuốc | ˈdrʌɡstɔː
    during | trong suốt | ˈdjʊərɪŋ
    dust | bụi | dʌst
    earn | kiếm (tiền) | ɜːn
    earring | hoa tai | ˈɪərɪŋ
    earth | trái đất | ɜːθ
    earthquake | động đất | ˈɜːθkweɪk
    easily | một cách dễ dàng | ˈiːzɪli
    east | phía đông
    editor | biên tập viên | ˈedɪtə
    education | giáo dục | ˌedʒʊˈkeɪʃən
    educational | mang tính giáo dục | ˌedʒʊˈkeɪʃənəl
    effect | hiệu ứng, tác động | ɪˈfekt
    effort | nỗ lực | ˈefət
    elderly | cao tuổi | ˈeldəli
    electric | chạy điện | ɪˈlektrɪk
    elevator | thang máy | ˈeləˌveɪtə
    elsewhere | nơi khác | ˌelsˈweə
    embarrassing | đáng xấu hổ | ɪmˈbærəsɪŋ
    emergency | tình huống khẩn cấp | ɪˈmɜːdʒənsi
    empty | trống rỗng | ˈemti
    endangered | có nguy cơ tuyệt chủng | ɪnˈdeɪndʒəd
    ending | đoạn kết | ˈendɪŋ
    energetic | tràn đầy năng lượng | ˌenəˈdʒetɪk
    enough | đủ | ɪˈnʌf
    enter | bước vào | ˈentə
    entertainment | giải trí | ˌentəˈteɪnmənt
    entrance | lối vào | enˈtrɑːns
    envelope | phong bì | ˈenvələʊp
    envy | sự ghen tị | ˈenvi
    episode | tập (phim) | ˈepɪsəʊd
    error | lỗi | ˈerə
    escalator | thang cuốn | ˈeskəleɪtə
    escape | trốn thoát | ɪˈskeɪp
    especially | đặc biệt là
    essay | bài luận | ˈeseɪ
    establish | thành lập | ɪˈstæblɪʃ
    euro | đồng euro | ˈjʊərəʊ
    even | thậm chí | ˈiːvən
    ever | từng, bao giờ | ˈevə
    exactly | chính xác | ɪɡˈzækli
    exam | kỳ thi | ɪɡˈzæm
    except | trừ, ngoại trừ | ɪkˈsept
    exchange | trao đổi | eksˈtʃeɪndʒ
    exhibition | triển lãm | eksɪˈbɪʃən
    exist | tồn tại | ɪɡˈzɪst
    expect | mong đợi | ɪkˈspekt
    experience | kinh nghiệm, trải nghiệm | ɪkˈspɪəriəns
    expert | chuyên gia | ˈekspɜːt
    explain | giải thích | ɪkˈspleɪn
    explanation | lời giải thích | ˌekspləˈneɪʃən
    express | tàu tốc hành | ɪkˈspres
    expression | biểu cảm, cách diễn đạt | əkˈspreʃn
    extra | thêm | ˈekstrə
    extremely | cực kỳ | ɪksˈtriːmli
    fact | sự thật | fækt
    fail | thất bại, trượt | feɪl
    fairly | khá | ˈfeəli
    fall | rơi, ngã | fɔːl
    fancy | cầu kỳ, sang trọng | ˈfænsi
    fantastic | tuyệt vời
    far | xa | fɑː
    fare | giá vé | feə
    fascinating | hấp dẫn, lôi cuốn | ˈfæsɪˌneɪtɪŋ
    fashion | thời trang | ˈfæʃən
    fault | lỗi | fɔːlt
    favour | ân huệ, sự giúp đỡ
    fear | nỗi sợ | fɪə
    feature | đặc điểm, tính năng | ˈfiːtʃəː
    fee | phí | fiː
    female | giống cái, nữ | ˈfiːmeɪl
    fence | hàng rào | fens
    few | một vài
    fiction | tiểu thuyết, hư cấu | ˈfɪkʃən
    fighter | chiến binh | ˈfaɪtə
    figure | con số, hình dáng | ˈfɪɡə
    film | bộ phim
    final | cuối cùng | faɪnl
    finally | cuối cùng | ˈfaɪnəli
    fisherman | ngư dân | ˈfɪʃəmən
    fit | vừa vặn, khỏe mạnh | fɪt
    fix | sửa chữa
    flea | bọ chét | fliː
    flight | chuyến bay | flaɪt
    float | nổi | fləʊt
    flood | lũ lụt
    flour | bột mì | flaʊə
    fog | sương mù | fɒɡ
    folder | thư mục, tập hồ sơ | ˈfəʊldə
    follow | đi theo | ˈfɒləʊ
    fool | kẻ ngốc | fuːl
    footballer | cầu thủ bóng đá | ˈfʊtbɔːlə
    forbid | cấm | fəˈbɪd
    force | lực, sức mạnh | fɔːs
    forever | mãi mãi | fəˈrevə
    fortunately | may mắn thay | ˈfɔːtʃənɪtli
    forward | về phía trước | ˈfɔːwəd
    frame | khung | freɪm
    frank | thẳng thắn | fræŋk
    freedom | tự do | ˈfriːdəm
    freeze | đóng băng | friːz
    fresh | tươi | freʃ
    fridge | tủ lạnh | frɪdʒ
    fried | chiên, rán | fraɪd
    friendship | tình bạn | ˈfrenʃɪp
    frighten | làm sợ hãi | ˈfraɪtən
    frightened | sợ hãi | fraɪtnd
    frightening | đáng sợ | ˈfraɪtənɪŋ
    fry | chiên, rán | fraɪ
    fully | hoàn toàn | ˈfʊli
    function | hoạt động, chức năng | ˈfʌŋʃən
    furniture | đồ nội thất | ˈfɜːnɪtʃə
    further | xa hơn, thêm nữa | ˈfɜːðə
    garage | nhà để xe | ˈɡærɪdʒ
    garlic | tỏi | ˈɡɑːlɪk
    gas | khí ga, xăng | ɡæs
    gate | cổng | ɡeɪt
    gather | tập hợp, thu thập | ˈɡæðə
    gender | giới tính | ˈdʒendə
    generation | thế hệ | ˌdʒenəˈreɪʃən
    gentle | nhẹ nhàng | dʒentl
    given | đã cho, được định sẵn | ˈɡɪvən
    globe | quả địa cầu | ɡləʊb
    glove | găng tay
    golden | bằng vàng, vàng | ˈɡəʊldən
    golf | môn gôn | ɡɒlf
    government | chính phủ | ˈɡʌvəmənt
    grace | sự duyên dáng | ɡreɪs
    gradually | dần dần | ˈɡrædʒuəli
    graduate | tốt nghiệp | ˈɡrædʒuət
    gram | gam | ɡræm
    grandchild | cháu (của ông bà) | ˈɡrændˌtʃaɪld
    granddad | ông (thân mật)
    granddaughter | cháu gái
    grandson | cháu trai | ˈɡrænsʌn
    granny | bà (thân mật) | ˈɡræni
    grateful | biết ơn | ɡreɪtfl
    greatly | rất nhiều | ˈɡreɪtliː
    greedy | tham lam | ˈɡriːdi
    grilled | nướng vỉ | ɡrɪld
    guard | bảo vệ, lính canh | ɡɑːd
    guidebook | sách hướng dẫn du lịch
    gun | súng
    ham | giăm bông | hæm
    handbag | túi xách | ˈhændˌbæɡ
    handicapped | khuyết tật | ˈhændikæpt
    handle | tay cầm | hændl
    happily | vui vẻ | ˈhæpɪli
    happiness | hạnh phúc | ˈhæpinɪs
    hardly | hầu như không | ˈhɑːdli
    harm | gây hại | hɑːm
    harmful | có hại | hɑːmfl
    harmony | sự hòa hợp | ˈhɑːməni
    hate | ghét | heɪt
    headphone | tai nghe | ˈhedfəʊn
    headteacher | hiệu trưởng | hedˈtiːtʃə
    heat | nhiệt, sức nóng | hiːt
    heating | hệ thống sưởi | ˈhiːtɪŋ
    heavily | nặng nề, rất nhiều | ˈhevɪli
    hero | anh hùng | ˈhɪərəʊ
    herself | chính cô ấy | hɜːˈself
    hey | này, ê | heɪ
    highway | đường cao tốc
    hike | chuyến đi bộ đường dài | haɪk
    hiking | đi bộ đường dài | ˈhaɪkɪŋ
    himself | chính anh ấy
    hiphop | nhạc hip hop
    hit | đánh, va đập | hɪt
    hockey | khúc côn cầu | ˈhɒki
    honour | danh dự | ˈɒnə
    horror | kinh dị, nỗi kinh hoàng | ˈhɒrə
    host | chủ nhà, người dẫn chương trình | həʊst
    however | tuy nhiên | haʊˈevə
    hug | ôm
    human | con người | ˈhjuːmən
    hundred | một trăm | ˈhʌndrəd
    hunter | thợ săn | ˈhʌntə
    ill | ốm | ɪl
    illegal | bất hợp pháp | ɪˈliːɡəl
    image | hình ảnh
    imagination | trí tưởng tượng | ɪˌmædʒəˈneɪʃən
    impact | tác động | ˈɪmpækt
    impatient | thiếu kiên nhẫn | ɪmˈpeɪʃənt
    importance | tầm quan trọng | ɪmˈpɔːtəns
    importantly | quan trọng là | ɪmˈpɔːtəntli
    impossible | không thể | ɪmˈpɒsɪbəl
    impress | gây ấn tượng | ɪmˈpres
    improve | cải thiện | ɪmˈpruːv
    inch | inch | ɪntʃ
    include | bao gồm | ɪnˈkluːd
    increase | tăng | ɪnˈkriːs
    indeed | thật vậy | ɪnˈdiːd
    independence | sự độc lập | ˌɪndɪˈpendəns
    indicate | chỉ ra | ˈɪndɪˌkeɪt
    indoor | trong nhà | ˈɪndɔː
    inexpensive | không đắt, rẻ | ˌɪnɪkˈspensɪv
    injure | làm bị thương | ˈɪndʒə
    inner | bên trong
    insect | côn trùng | ˈɪnsekt
    inspiration | cảm hứng | ˌɪnspɪˈreɪʃən
    instant | ngay lập tức | ˈɪnstənt
    instead | thay vào đó | ɪnˈsted
    instrument | nhạc cụ, dụng cụ | ˈɪnstrəmənt
    intelligence | trí thông minh | ɪnˈtelɪdʒəns
    intelligent | thông minh | ɪnˈtelɪdʒənt
    interest | sự quan tâm, lãi suất | ˈɪntrest
    international | quốc tế | ˌɪntəˈnæʃnl
    invade | xâm lược | ɪnˈveɪd
    invent | phát minh | ɪnˈvent
    invention | phát minh | ɪnˈvenʃən
    invite | mời | ɪnˈvaɪt
    issue | vấn đề | ˈɪʃuː
    itself | chính nó | ɪtˈself
    jelly | thạch, thạch rau câu | ˈdʒeli
    joke | trò đùa | dʒəʊk
    joy | niềm vui | dʒɔɪ
    junior | cấp dưới, đàn em | ˈdʒuːniə
    junk | đồ bỏ đi | dʒʌŋk
    killer | kẻ sát nhân | ˈkɪlə
    kilo | ký (kg) | ˈkiːləʊ
    kilogram | ki-lô-gam | ˈkɪləɡræm
    kilometre | ki-lô-mét | kɪˈlɒmɪtə
    kindly | tử tế | ˈkaɪnli
    kit | bộ dụng cụ | kɪt
    knock | gõ cửa | nɒk
    labour | lao động | ˈleɪbə
    lack | sự thiếu | læk
    land | đất liền, hạ cánh | lænd
    lane | làn đường, ngõ | leɪn
    last | cuối cùng, trước | lɑːst
    latest | mới nhất | ˈleɪtɪst
    latter | cái sau, thứ hai
    law | luật | lɔː
    lawyer | luật sư | ˈlɔːjə
    laziness | sự lười biếng
    lead | dẫn dắt
    learner | người học | ˈlɜːnə
    least | ít nhất | liːst
    leather | da thuộc | ˈleðə
    leisure | thời gian rảnh | ˈleʒə
    lemonade | nước chanh | ˌlemənˈeɪd
    lend | cho mượn | lend
    less | ít hơn | les
    level | cấp độ | ˈlevəl
    liberty | tự do | ˈlɪbəti
    licence | giấy phép | ˈlaɪsəns
    lie | nói dối, nằm | laɪ
    lifestyle | lối sống | ˈlaɪfˌstaɪl
    likely | có khả năng | ˈlaɪkli
    lip | môi | lɪp
    litre | lít | ˈliːtə
    lively | sôi nổi | ˈlaɪvli
    load | tải, hàng chở | ləʊd
    local | địa phương | ləʊkl
    lock | khóa | lɒk
    logical | hợp lý | ˈlɒdʒɪkəl
    loose | lỏng, rộng | luːs
    lose | mất, thua | luːz
    lost | bị lạc, đã mất | lɒst
    loudly | ầm ĩ, to tiếng | ˈlaʊdli
    lover | người yêu | ˈlʌvə
    low | thấp | ləʊ
    luckily | may mắn thay | ˈlʌkɪli
    lunchtime | giờ ăn trưa | ˈlʌntʃtaɪm
    lyric | lời bài hát | ˈlɪrɪk
    mad | điên, giận dữ
    magic | phép thuật | ˈmædʒɪk
    mainly | chủ yếu | ˈmeɪnli
    major | chính, quan trọng | ˈmeɪdʒə
    maker | nhà sản xuất | ˈmeɪkə
    male | nam giới | meɪl
    mall | trung tâm mua sắm | mɔːl
    manage | quản lý, xoay xở | ˈmænɪdʒ
    manager | quản lý | ˈmænɪdʒə
    manner | cách thức, thái độ | ˈmænə
    mark | dấu, điểm số | mɑːk
    married | đã kết hôn | ˈmærɪd
    marry | kết hôn | ˈmæri
    marvellous | tuyệt diệu | ˈmɑːvələs
    material | vật liệu | məˈtɪəriəl
    max | tối đa | mæks
    meaning | ý nghĩa | ˈmiːnɪŋ
    medal | huy chương | medl
    medical | y tế | ˈmedɪkl
    melon | dưa | ˈmelən
    member | thành viên | ˈmembə
    mention | đề cập | menʃn
    menu | thực đơn | ˈmenjuː
    method | phương pháp | ˈmeθəd
    metre | mét | ˈmiːtə
    midday | buổi trưa | mɪdˈdeɪ
    midnight | nửa đêm
    might | có lẽ, có thể | maɪt
    military | quân sự | ˈmɪlɪtri
    million | triệu
    missing | mất tích, thiếu | ˈmɪsɪŋ
    mistake | lỗi sai | mɪˈsteɪk
    mix | trộn | mɪks
    model | mô hình, người mẫu | mɒdl
    modern | hiện đại | ˈmɒdən
    mood | tâm trạng
    mosque | nhà thờ Hồi giáo | mɒsk
    mostly | phần lớn | ˈməʊstli
    motorway | đường cao tốc | ˈməʊtəweɪ
    mug | cốc to | mʌɡ
    murder | vụ giết người | ˈmɜːdə
    mushroom | nấm | ˈmʌʃˌruːm
    musical | thuộc về âm nhạc | ˈmjuzɪkəl
    myself | chính tôi | maɪˈself
    mysterious | bí ẩn | mɪˈstɪəriəs
    napkin | khăn ăn | ˈnæpˌkɪn
    nation | quốc gia, dân tộc | ˈneɪʃən
    national | thuộc quốc gia | ˈnæʃənəl
    native | bản địa | ˈneɪtɪv
    nature | thiên nhiên | ˈneɪtʃə
    nearly | gần như | ˈnɪəli
    necessary | cần thiết | ˈnesəsri
    negative | tiêu cực, âm | ˈneɡətɪv
    nervous | lo lắng, hồi hộp | ˈnɜːvəs
    net | lưới, ròng | net
    next | tiếp theo | nekst
    nobody | không ai
    noisy | ồn ào | ˈnɔɪzi
    noon | buổi trưa | nuːn
    normal | bình thường | ˈnɔːməl
    north | phía bắc | nɔːθ
    notice | chú ý, thông báo | ˈnəʊtɪs
    noun | danh từ | naʊn
    novel | tiểu thuyết | ˈnɒvəl
    nowadays | ngày nay | ˈnaʊədeɪz
    oak | cây sồi | əʊk
    occupation | nghề nghiệp | ˌɒkjʊˈpeɪʃən
    offer | lời đề nghị | ˈɒfə
    official | chính thức | əˈfɪʃəl
    oil | dầu | ɔɪl
    omelette | trứng tráng | ˈɒmlɪt
    onion | hành tây | ˈʌnjən
    online | trực tuyến | ˈɒnlaɪn
    operate | vận hành | ˈɒpəreɪt
    oppose | phản đối | əˈpəʊz
    opposite | đối diện, ngược lại | ˈɒpəzɪt
    organise | tổ chức
    organised | có tổ chức
    original | nguyên bản, độc đáo | əˈrɪdʒɪnəl
    orphan | trẻ mồ côi | ˈɔːfən
    ourselves | chính chúng ta | aʊəˈselvz
    oven | lò nướng | ʌvn
    overseas | ở nước ngoài | ˌəʊvəˈsiːz
    overweight | thừa cân | ˌəʊvəˈweɪt
    pacific | Thái Bình Dương | pəˈsɪfɪk
    pack | gói, đóng gói | pæk
    painter | họa sĩ | ˈpeɪntə
    pal | bạn thân | pæl
    pan | chảo | pæn
    panic | hoảng loạn
    part | phần | pɑːt
    partly | một phần | ˈpɑːtli
    pass | vượt qua, đưa
    passage | đoạn văn, lối đi | ˈpæsɪdʒ
    pasta | mì Ý | ˈpæstə
    path | con đường mòn
    patient | bệnh nhân
    pea | đậu Hà Lan | piː
    peaceful | yên bình | piːsfl
    pear | quả lê | peə
    pence | đồng xu penny
    penfriend | bạn qua thư
    perfect | hoàn hảo | ˈpɜːfɪkt
    perfectly | một cách hoàn hảo | ˈpɜːfɪkli
    perform | biểu diễn, thực hiện | pəˈfɔːm
    performance | buổi biểu diễn | pəˈfɔːməns
    perhaps | có lẽ | pəˈhæps
    permission | sự cho phép | pəˈmɪʃən
    personality | tính cách | pɜːsəˈnælətɪ
    petrol | xăng | ˈpetrəl
    photograph | bức ảnh | ˈfəʊtəˌɡrɑːf
    photographer | nhiếp ảnh gia | fəˈtɒɡrəfə
    photography | nhiếp ảnh | fəˈtɒɡrəfi
    physical | thuộc thể chất | ˈfɪzɪkəl
    physically | về mặt thể chất | ˈfɪzɪkli
    pile | chồng, đống | paɪl
    pilgrim | người hành hương | ˈpɪlɡrɪm
    pill | viên thuốc | pɪl
    pity | lòng thương hại, điều đáng tiếc | ˈpɪti
    plant | cây, thực vật | plɑːnt
    plastic | nhựa | ˈplæstɪk
    plate | cái đĩa | pleɪt
    playful | vui tươi, hay đùa | pleɪfl
    playground | sân chơi | ˈpleɪɡraʊnd
    pleasant | dễ chịu
    pleased | hài lòng | pliːzd
    pleasing | dễ chịu, vừa ý | ˈpliːzɪŋ
    plenty | nhiều, dồi dào | ˈplenti
    plural | số nhiều | ˈplʊərəl
    plus | cộng, thêm | plʌs
    police | cảnh sát | pəˈliːs
    policeman | nam cảnh sát | pəˈliːsmən
    policewoman | nữ cảnh sát
    polite | lịch sự | pəˈlaɪt
    political | thuộc chính trị | pəˈlɪtɪkəl
    pollute | làm ô nhiễm | pəˈluːt
    popular | phổ biến, nổi tiếng | ˈpɒpjʊlə
    population | dân số | ˌpɒpjʊˈleɪʃən
    portrait | bức chân dung | ˈpɔːtreɪt
    position | vị trí | pəˈzɪʃən
    possible | có thể | ˈpɒsəbəl
    possibly | có thể | ˈpɒsəbli
    pour | rót | pɔː
    power | sức mạnh, quyền lực | paʊə
    powerful | mạnh mẽ | paʊəfl
    precise | chính xác | prɪˈsaɪs
    predict | dự đoán | prɪˈdɪkt
    prediction | lời dự đoán | prɪˈdɪkʃən
    prefer | thích hơn | prɪˈfɜː
    prepare | chuẩn bị | prɪˈpeə
    pressure | áp lực | ˈpreʃə
    pretend | giả vờ | prəˈtend
    prevent | ngăn chặn | prɪˈvent
    pride | niềm tự hào
    principal | hiệu trưởng, chính | ˈprɪnsɪpəl
    print | in | prɪnt
    printer | máy in | ˈprɪntə
    private | riêng tư
    pro | dân chuyên nghiệp | prəʊ
    probably | có lẽ, nhiều khả năng | ˈprɒbəbli
    produce | sản xuất | prəˈdʒuːs
    product | sản phẩm | ˈprɒdəkt
    production | sự sản xuất | prəˈdʌkʃn
    professional | chuyên nghiệp | prəˈfeʃənəl
    progressive | tiến bộ | prəˈɡresɪv
    promise | lời hứa | ˈprɒmɪs
    pronounce | phát âm | prəˈnaʊns
    pronunciation | cách phát âm
    proper | đúng đắn, thích hợp | ˈprɒpə
    provide | cung cấp | prəˈvaɪd
    psychologist | nhà tâm lý học
    public | công chúng | ˈpʌblɪk
    publish | xuất bản
    pull | kéo | pʊl
    punctuation | dấu câu | ˌpʌŋktʃuˈeɪʃən
    purpose | mục đích | ˈpɜːpəs
    pursue | theo đuổi | pəˈsjuː
    quality | chất lượng | ˈkwɒlɪti
    queen | nữ hoàng | kwiːn
    quick | nhanh | kwɪk
    quietly | một cách yên lặng | ˈkwaɪɪtli
    quit | bỏ, thôi | kwɪt
    quite | khá, khá là | kwaɪt
    quiz | câu đố kiểm tra | kwɪz
    racket | vợt | ˈrækɪt
    raincoat | áo mưa | ˈreɪnkəʊt
    raise | nâng lên | reɪz
    range | phạm vi, dãy | reɪndʒ
    rap | nhạc rap | ræp
    rate | tỷ lệ, tốc độ | reɪt
    rather | khá, hơn | ˈrɑːðə
    rating | xếp hạng | ˈreɪtɪŋ
    raw | sống, thô | rɔː
    ray | tia | reɪ
    reach | với tới, đạt tới | riːtʃ
    realise | nhận ra
    receipt | biên lai | rɪˈsiːt
    receive | nhận | rɪˈsiːv
    recent | gần đây | ˈriːsənt
    recently | gần đây | ˈriːsəntli
    receptionist | nhân viên lễ tân | rɪˈsepʃənɪst
    record | ghi lại, thu âm | ˈrekɔːd
    recycle | tái chế | ˌriːˈsaɪkəl
    refer | nhắc đến, tham khảo | rɪˈfɜː
    reflect | phản chiếu | rɪˈflekt
    refrigerator | tủ lạnh | rɪˈfrɪdʒəˌreɪtə
    regret | hối tiếc | rɪˈɡret
    regular | đều đặn, thường xuyên | ˈreɡjʊlə
    regularly | đều đặn | ˈreɡjʊləli
    relax | thư giãn | rɪˈlæks
    relaxed | thoải mái | rɪˈlækst
    release | sự phát hành, sự thả | rəˈliːs
    remain | còn lại, vẫn | rɪˈmeɪn
    remind | nhắc nhở | rəˈmaɪnd
    remote | xa xôi, từ xa | rɪˈməʊt
    rent | tiền thuê
    repair | sự sửa chữa | rɪˈpeə
    replace | thay thế
    reply | câu trả lời | rɪˈplaɪ
    report | báo cáo | rɪˈpɔːt
    represent | đại diện | ˌreprɪˈzent
    request | yêu cầu | rɪˈkwest
    research | nghiên cứu | ˈriːsɜːtʃ
    response | phản hồi | rɪˈspɒns
    retire | nghỉ hưu | rɪˈtaɪə
    retired | đã nghỉ hưu | rɪˈtaɪəd
    return | sự trở lại | rɪˈtɜːn
    reunion | cuộc họp mặt | riːˈjuːnjən
    reveal | tiết lộ | rɪˈviːl
    rhythm | nhịp điệu | ˈrɪðəm
    roast | quay, nướng | rəʊst
    rob | cướp | rɒb
    robbery | vụ cướp | ˈrɒbəri
    robin | chim cổ đỏ | ˈrɒbɪn
    rock | đá | rɒk
    roll | cuộn, lăn | rəʊl
    romance | chuyện tình lãng mạn | rəˈmæns
    romantic | lãng mạn | rəˈmæntɪk
    roof | mái nhà | ruːf
    root | rễ | ruːt
    rope | dây thừng | rəʊp
    roughly | khoảng, đại khái | ˈrʌfli
    round | vòng quanh | raʊnd
    roundabout | bùng binh
    royal | hoàng gia
    rugby | bóng bầu dục | ˈrʌɡbi
    ruin | phá hỏng | ˈruːɪn
    rumour | tin đồn | ˈruːmə
    runner | vận động viên chạy | ˈrʌnə
    running | chạy bộ | ˈrʌnɪŋ
    rush | sự vội vã
    sadly | buồn bã, đáng tiếc | ˈsædli
    safe | an toàn
    sailing | chèo thuyền buồm | ˈseɪlɪŋ
    sake | vì lợi ích của | seɪk
    salt | muối | sɒlt
    sample | mẫu | ˈsɑːmpəl
    sandy | có cát | ˈsændi
    satisfy | làm hài lòng | ˈsætɪsfaɪ
    sauce | nước sốt | sɔːs
    sausage | xúc xích | ˈsɒsɪdʒ
    scale | quy mô, thang đo | skeɪl
    scarf | khăn quàng | skɑːf
    scene | cảnh | siːn
    scenery | phong cảnh | ˈsiːnəri
    schedule | lịch trình | ˈʃedʒuːl
    schoolchild | học sinh | ˈskuːltʃaɪld
    schoolwork | bài vở ở trường | ˈskuːlˌwɜːk
    scientific | khoa học | ˌsaɪənˈtɪfɪk
    scissors | cái kéo | ˈsɪzəz
    scream | tiếng la hét | skriːm
    screen | màn hình | skriːn
    screw | ốc vít | skruː
    script | kịch bản | skrɪpt
    seafood | hải sản | ˈsiːfuːd
    search | sự tìm kiếm | sɜːtʃ
    seaside | bờ biển | ˌsiːˈsaɪd
    secret | bí mật
    secretary | thư ký | ˈsekrətəri
    seed | hạt giống | siːd
    seek | tìm kiếm | siːk
    seem | dường như
    semester | học kỳ | sɪˈmestə
    send | gửi | send
    senior | cao cấp, lớn tuổi | ˈsiːnjə
    sense | giác quan, ý thức
    separate | riêng biệt
    seriously | nghiêm túc | ˈsɪəriəsli
    serve | phục vụ | sɜːv
    several | vài | ˈsevrəl
    sew | may, khâu | səʊ
    shade | bóng râm | ʃeɪd
    shall | sẽ (trợ động từ)
    shampoo | dầu gội
    shape | hình dạng | ʃeɪp
    shell | vỏ | ʃel
    shine | chiếu sáng | ʃaɪn
    shock | cú sốc | ʃɒk
    shoot | bắn | ʃuːt
    shore | bờ biển | ʃɔː
    shot | cú bắn, phát bắn | ʃɒt
    shout | hét lên
    shut | đóng
    sightseeing | tham quan
    silence | sự im lặng | ˈsaɪləns
    silently | một cách im lặng | ˈsaɪləntli
    silly | ngớ ngẩn | ˈsɪli
    similar | tương tự | ˈsɪmɪlə
    simple | đơn giản | ˈsɪmpəl
    simply | đơn giản là | ˈsɪmpli
    since | kể từ khi | sɪns
    singing | ca hát
    single | đơn, độc thân | sɪŋɡl
    singular | số ít | ˈsɪŋɡjʊlə
    sink | bồn rửa | sɪŋk
    situation | tình huống | ˌsɪtjuːˈeɪʃən
    skate | trượt băng | skeɪt
    skateboarding | trượt ván
    skating | trượt băng | ˈskeɪtɪŋ
    ski | ván trượt tuyết | ʃiː
    skiing | trượt tuyết | skiɪŋ
    slave | nô lệ | sleɪv
    sleepless | không ngủ được | ˈsliːpləs
    sleepy | buồn ngủ | ˈsliːpi
    slice | lát, miếng | slaɪs
    slide | trượt
    slim | mảnh mai | slɪm
    slowly | chậm rãi | ˈsləʊli
    smooth | mịn, trơn | smuːð
    smoothly | trôi chảy, êm ái | ˈsmuːðli
    snack | đồ ăn vặt | snæk
    snowboarding | trượt ván tuyết | ˈsnəʊbɔːdɪŋ
    soap | xà phòng | səʊp
    society | xã hội | səˈsaɪəti
    soda | nước ngọt có ga | ˈsəʊdə
    soft | mềm | sɒft
    softly | nhẹ nhàng | ˈsɒftli
    software | phần mềm | ˈsɒfˌweə
    solution | giải pháp | səˈluːʃən
    somebody | ai đó | ˈsʌmˌbɒdi
    someday | một ngày nào đó
    somewhere | đâu đó | ˈsʌmweː
    sound | âm thanh | saʊnd
    source | nguồn | sɔːs
    south | phía nam | saʊθ
    space | không gian | speɪs
    spaceship | tàu vũ trụ
    spaghetti | mì Ý | spəˈɡeti
    speaker | loa, người nói | ˈspiːkə
    specific | cụ thể | spɪˈsɪfɪk
    speed | tốc độ | spiːd
    spill | làm đổ | spɪl
    splash | bắn tung tóe | splæʃ
    split | chia ra, tách ra | splɪt
    spread | lan rộng, trải ra | spriːd
    square | hình vuông | skweə
    staff | nhân viên | stɑːf
    stair | bậc thang | steə
    stamp | tem | stæmp
    state | bang, trạng thái | steɪt
    statement | lời tuyên bố | steɪtmnt
    statue | bức tượng | ˈstætʃuː
    steak | bít tết
    steal | ăn cắp | stiːl
    stomachache | đau bụng | ˈstʌməkˌeɪk
    storm | cơn bão | stɔːm
    stove | bếp lò | stəʊv
    stranger | người lạ | ˈstreɪndʒə
    strength | sức mạnh | streŋθ
    strike | cuộc đình công | straɪk
    string | dây, sợi dây | strɪŋ
    strongly | mạnh mẽ | ˈstrɒŋli
    structure | cấu trúc | ˈstrʌkʃə
    stuff | đồ đạc, thứ | stʌf
    style | phong cách | staɪl
    succeed | thành công | səkˈsiːd
    success | sự thành công | səkˈses
    successfully | một cách thành công | səkˈsesfəli
    such | như vậy, như thế
    sudden | đột ngột | ˈsʌdən
    suggest | đề nghị, gợi ý | səˈdʒest
    suit | bộ com lê | suːt
    suitable | phù hợp | ˈsjuːtəbl
    summary | bản tóm tắt | ˈsʌməri
    sunflower | hoa hướng dương | ˈsʌnflaʊə
    sunglasses | kính râm
    sunlight | ánh nắng | ˈsʌnˌlaɪt
    superlative | so sánh nhất | suːˈpɜːlətɪv
    superstar | siêu sao | ˈsuːpəˌstɑː
    supper | bữa tối | ˈsʌpə
    support | sự ủng hộ | səˈpɔːt
    surfing | lướt sóng
    surname | họ | ˈsɜːˌneɪm
    surprised | ngạc nhiên | səˈpraɪzd
    surprising | đáng ngạc nhiên | səˈpraɪzɪŋ
    survive | sống sót | səˈvaɪv
    swallow | nuốt | ˈswɒləʊ
    sweat | đổ mồ hôi | swet
    sweetheart | người yêu | ˈswiːtˌhɑːt
    swimsuit | đồ bơi | ˈswɪmsut
    symbol | biểu tượng | ˈsɪmbəl
    symphony | bản giao hưởng | ˈsɪmfəni
    system | hệ thống | ˈsɪstəm
    tablespoon | muỗng canh | ˈteɪbəlˌspuːn
    talent | tài năng | ˈtælənt
    tap | vòi nước | tæp
    tape | băng dính, băng ghi | teɪp
    target | mục tiêu | ˈtɑːɡɪt
    task | nhiệm vụ | tɑːsk
    tear | nước mắt | teə
    teenage | tuổi thiếu niên | ˈtiːneɪdʒ
    teenager | thiếu niên | ˈtiːnˌeɪdʒə
    terrify | làm khiếp sợ | ˈterɪfaɪ
    text | văn bản | tekst
    textbook | sách giáo khoa | ˈtekstbʊk
    theirs | của họ | ðeəz
    themselves | chính họ | ðemˈselvz
    therefore | vì vậy | ˈðeəfɔː
    thief | kẻ trộm | θiːf
    third | thứ ba | θɜːd
    thirsty | khát | ˈθɜːsti
    though | mặc dù | ðəʊ
    thought | suy nghĩ | θɔːt
    thousand | một nghìn | θaʊznd
    thunderstorm | bão sấm sét | ˈθʌndəˌstɔːm
    tidy | gọn gàng | ˈtaɪdi
    tie | cà vạt, buộc | taɪ
    tights | quần bó | taɪts
    till | cho đến khi | tɪl
    timetable | thời gian biểu | ˈtaɪmˌteɪbəl
    tip | tiền boa, mẹo | tɪp
    title | tiêu đề | ˈtaɪtəl
    toast | bánh mì nướng | təʊst
    toe | ngón chân | təʊ
    tone | giọng điệu | təʊn
    toothache | đau răng | ˈtuθˌeɪk
    toothbrush | bàn chải đánh răng | ˈtuːθbrʌʃ
    tour | chuyến tham quan | tɔː
    tourist | khách du lịch | ˈtʊərɪst
    towards | về phía | təˈwɔːdz
    track | đường đua, dấu vết | træk
    trade | thương mại | treɪd
    tradition | truyền thống | trəˈdɪʃən
    traditional | truyền thống | trəˈdɪʃənəl
    training | sự huấn luyện | ˈtreɪnɪŋ
    tram | xe điện | træm
    trap | cái bẫy
    traveller | du khách | ˈtrævələ
    trick | mánh khóe | trɪk
    trouble | rắc rối | ˈtʃrʌbəl
    truly | thực sự | ˈtruːli
    trust | tin tưởng
    truth | sự thật | truːθ
    tune | giai điệu | tjuːn
    twice | hai lần | twaɪs
    uncertain | không chắc chắn | ʌnˈsɜːtən
    uncomfortable | khó chịu | ʌnˈkʌmftəbl
    understand | hiểu | ˌʌndəˈstænd
    underwater | dưới nước | ʌndəˈwɔːtə
    uneasy | bất an | ʌnˈiːzi
    unfair | không công bằng | ʌnˈfeə
    unforgettable | khó quên | ˌʌnfəˈɡetəbəl
    unfortunately | thật không may | ʌnˈfɔːtjʊnətli
    unhappy | không vui | ʌnˈhæpi
    unhealthy | không lành mạnh | ʌnˈhelθi
    uniform | đồng phục | ˈjuːnɪfɔːm
    unimportant | không quan trọng | ˌʌnɪmˈpɔːtənt
    unit | đơn vị | ˈjuːnɪt
    university | trường đại học | junɪˈvɜːsəti
    unknown | chưa biết | ʌnəʊn
    unlike | không giống | ʌnˈlaɪk
    unnecessary | không cần thiết | ʌnˈnesəsrɪ
    unpleasant | khó chịu | ʌnˈpleznt
    unusual | khác thường | ʌnˈjuːʒəl
    upon | trên | əˈpɒn
    upset | buồn bực | ʌpˈset
    upstairs | trên lầu | ˌʌpˈsteəz
    used | đã dùng, cũ | juːzd
    useful | hữu ích | ˈjuːsfəl
    usual | thường lệ | ˈjuːʒʊəl
    valley | thung lũng | ˈvæli
    value | giá trị | ˈvæljuː
    verb | động từ | vɜːb
    view | tầm nhìn | vjuː
    violent | bạo lực | ˈvaɪələnt
    visitor | khách tham quan | ˈvɪzɪtə
    voice | giọng nói | vɔɪs
    walking | đi bộ | ˈwɔːkɪŋ
    wander | đi lang thang | ˈwɒndə
    wave | sóng | weɪv
    weak | yếu | wik
    wealth | sự giàu có | welθ
    web | mạng, mạng nhện | web
    website | trang web | ˈwebsaɪt
    wedding | đám cưới | ˈwedɪŋ
    weekday | ngày trong tuần
    weekly | hằng tuần | ˈwiːkli
    weep | khóc | wiːp
    weigh | cân nặng | weɪ
    weight | cân nặng | weɪt
    west | phía tây
    wet | ướt | wet
    whatever | bất cứ điều gì | wɒtˈevə
    wheelchair | xe lăn | ˈwiːltʃeə
    while | trong khi
    whole | toàn bộ | həʊl
    whom | ai (tân ngữ) | huːm
    wide | rộng | waɪd
    widely | rộng rãi | ˈwaɪdli
    wild | hoang dã
    windy | nhiều gió | ˈwɪndi
    wine | rượu vang | waɪn
    winner | người chiến thắng | ˈwɪnə
    wisdom | sự khôn ngoan | ˈwɪzdəm
    wise | khôn ngoan | waɪz
    within | trong vòng | wɪðˈɪn
    without | không có | wɪðˈaʊt
    wonder | tự hỏi | ˈwʌndə
    wood | gỗ | wʊd
    wooden | bằng gỗ | wʊdn
    wool | len | wʊl
    worldwide | toàn thế giới | ˈwɜːldˌwaɪd
    worried | lo lắng | ˈwʌrid
    worse | tệ hơn | wɜːs
    worst | tệ nhất | wɜːst
    writing | việc viết | ˈraɪtɪŋ
    yeah | ừ, vâng | je
    youth | tuổi trẻ | juːθ
    zone | khu vực | zəʊn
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
    abandon | bỏ rơi | əˈbændən
    able | có thể, có khả năng | eɪbl
    abnormal | bất thường | ˌæbˈnɔːməl
    aboard | trên tàu | əˈbɔːd
    aborigine | thổ dân
    absence | sự vắng mặt | æbsns
    absent | vắng mặt | æbsnt
    absolute | tuyệt đối | ˈæbsəluːt
    absolutely | hoàn toàn | ˈæbsəˌluːtli
    absorb | hấp thụ | əbˈzɔːb
    abstract | trừu tượng | ˈæbˌstrækt
    abundance | sự dồi dào | əˈbʌndns
    academic | học thuật | ˌækəˈdemɪk
    academy | học viện | əˈkædəmi
    accent | giọng, trọng âm | ˈæksənt
    acceptance | sự chấp nhận | əkˈseptəns
    access | quyền truy cập | ˈækses
    accessible | dễ tiếp cận | əkˈsesɪbəl
    accessory | phụ kiện | əkˈsesri
    accidental | tình cờ | ˌæksɪˈdentl
    accidentally | tình cờ | ˌæksɪˈdentli
    accompany | đi cùng | əˈkʌmpəni
    accomplish | hoàn thành | əˈkʌmplɪʃ
    accountant | kế toán viên
    accuracy | độ chính xác | ˈækjʊrəsi
    accurately | một cách chính xác | ˈækjərɪtli
    accuse | buộc tội | əˈkjuːz
    accustom | làm cho quen | əˈkʌstəm
    ache | cơn đau nhức | eɪk
    acknowledgement | sự thừa nhận
    acquaintance | người quen | əˈkweɪntəns
    acquire | đạt được | əˈkwaɪə
    active | năng động | ˈæktɪv
    actress | nữ diễn viên | ˈæktrɪs
    ad | quảng cáo | æd
    adapt | thích nghi | əˈdæpt
    addressee | người nhận | ˌædreˈsiː
    administration | sự quản lý | ədˌmɪnɪˈstreɪʃən
    admission | sự cho vào | ædˈmɪʃn
    adopt | nhận nuôi, áp dụng | əˈdɒpt
    adorable | đáng yêu | əˈdɔːrəbəl
    advance | tiến lên | ədˈvɑːns
    adverb | trạng từ | ˈædvɜːb
    adverbial | thuộc trạng từ | ədˈvɜːbiəl
    advert | quảng cáo | ˈædvɜːt
    advertise | quảng cáo | ˈædvəˌtaɪz
    advisor | cố vấn | ædˈvaɪzə
    aerobics | thể dục nhịp điệu | əˈrəʊbɪks
    affect | ảnh hưởng đến | əˈfekt
    affection | tình cảm | əˈfekʃən
    afford | đủ khả năng chi trả | əˈfɔːd
    afterward | sau đó | ˈɑːftəwəd
    afterwards | sau đó | ˈɑːftəwədz
    agenda | chương trình nghị sự
    aggressive | hung hăng
    agreement | thỏa thuận | əˈɡriːmənt
    agricultural | thuộc nông nghiệp | ˌæɡrɪˈkʌltjʊərəl
    aid | sự giúp đỡ | eɪd
    aim | mục tiêu | eɪm
    airline | hãng hàng không | ˈeəˌlaɪn
    alcohol | rượu bia | ˈælkəhɒl
    alcoholic | có cồn | ˌælkəˈhɒlɪk
    alike | giống nhau | əˈlaɪk
    allergic | dị ứng | əˈlɜːdʒɪk
    allowance | tiền trợ cấp
    aloud | thành tiếng | əˈlaʊd
    alphabet | bảng chữ cái | ˈælfəˌbet
    alternative | sự thay thế | ɒlˈtɜːnətɪv
    altogether | hoàn toàn | ɔːltʊˈɡeðə
    amazed | kinh ngạc | əˈmeɪzd
    amazing | tuyệt vời | əˈmeɪzɪŋ
    ambitious | đầy tham vọng
    ambulance | xe cứu thương | ˈæmbjələns
    amount | số lượng | əˈmaʊnt
    amusing | thú vị, buồn cười | əˈmjuːzɪŋ
    analyse | phân tích
    anger | cơn giận | ˈæŋɡə
    angle | góc
    animated | hoạt hình, sống động | ˈænɪmeɪtɪd
    animation | phim hoạt hình | ˌænɪˈmeɪʃən
    announce | thông báo | əˈnaʊns
    announcement | lời thông báo
    annoyance | sự bực mình | əˈnɔɪəns
    annoyed | bực mình | əˈnɔɪd
    annual | hằng năm | ˈænjuəl
    annually | hằng năm | ˈænjʊəli
    ant | con kiến | ænt
    anti | chống lại | ˈænti
    antique | đồ cổ | ˌænˈtiːk
    antonym | từ trái nghĩa | ˈæntəˌnɪm
    anxiety | sự lo lắng | æŋˈzaɪəti
    anxiously | một cách lo lắng
    anyhow | dù sao đi nữa
    ape | vượn | eɪp
    apology | lời xin lỗi | əˈpɒlədʒi
    apparent | rõ ràng | əˈpærənt
    appeal | sự hấp dẫn, lời kêu gọi | əˈpiːl
    appetite | sự thèm ăn | ˈæpɪtaɪt
    applaud | vỗ tay | əˈplɔːd
    applause | tràng pháo tay | əˈplɔːz
    application | ứng dụng, đơn xin | ˌæplɪˈkeɪʃən
    appoint | bổ nhiệm | əˈpɔɪnt
    appreciation | sự trân trọng | əˌpriːʃiˈeɪʃən
    approach | cách tiếp cận | əˈprəʊtʃ
    approval | sự chấp thuận | əˈpruːvəl
    approve | chấp thuận | əˈpruːv
    approximately | khoảng | əˈprɒksɪmətli
    arise | nảy sinh | əˈraɪz
    arithmetic | số học | əˈrɪθmətɪk
    army | quân đội | ˈɑːmi
    arrange | sắp xếp | əˈreɪndʒ
    arrangement | sự sắp xếp | əˈreɪndʒmənt
    arrest | bắt giữ | əˈrest
    arrival | sự đến nơi | əˈraɪvl
    arrow | mũi tên | ˈærəʊ
    artist | nghệ sĩ | ˈɑːtɪst
    artistic | có tính nghệ thuật | ɑːˈtɪstɪk
    ashamed | xấu hổ | əˈʃeɪmd
    aside | sang một bên | əˈsaɪd
    aspect | khía cạnh | ˈæspekt
    aspirin | thuốc aspirin | ˈæsprɪn
    assign | giao việc | əˈsaɪn
    assignment | bài tập, nhiệm vụ | əˈsaɪnmənt
    assist | hỗ trợ | əˈsɪst
    assistance | sự hỗ trợ | əˈsɪstəns
    associate | liên kết | əˈsəʊʃiət
    assume | cho rằng | əˈsjuːm
    astronomer | nhà thiên văn | əˈstrɒnəmə
    athletic | khỏe mạnh, thể thao | æθˈletɪk
    atmosphere | bầu không khí | ˈætməsˌfɪə
    atomic | thuộc nguyên tử | əˈtɒmɪk
    attach | đính kèm | əˈtætʃ
    attachment | tệp đính kèm | əˈtætʃmənt
    attain | đạt được | əˈteɪn
    attend | tham dự | əˈtend
    attract | thu hút | əˈtrækt
    attraction | sự thu hút | əˈtrækʃn
    authority | chính quyền, quyền lực | ɔːˈθɒrəti
    auxiliary | phụ trợ | ɔːɡˈzɪləri
    available | có sẵn | əˈveɪləbəl
    avenue | đại lộ | ˈævəˌnjuː
    aware | nhận thức được | əˈweə
    awareness | sự nhận thức | əˈweənəs
    awesome | tuyệt vời | ˈɔːsəm
    awkward | vụng về, khó xử | ˈɔːkwəd
    babysit | trông trẻ | ˈbeɪbisɪt
    babysitter | người trông trẻ | ˈbeɪbiˌsɪtə
    backache | đau lưng | ˈbækeɪk
    backpack | ba lô | ˈbækpæk
    backpacker | khách du lịch bụi
    backpacking | du lịch bụi
    bacon | thịt xông khói | ˈbeɪkən
    baggage | hành lý | ˈbæɡɪdʒ
    baker | thợ làm bánh | ˈbeɪkə
    bald | hói | bɔːld
    bandage | băng gạc | ˈbændɪdʒ
    bang | tiếng nổ | bæŋ
    bare | trần, trống trơn | beə
    barely | hầu như không | ˈbeəli
    bark | sủa | bɑːk
    barman | nhân viên pha chế | ˈbɑːmən
    barrel | thùng tròn | bærl
    basement | tầng hầm | ˈbeɪsmənt
    basin | chậu rửa | ˈbeɪsɪn
    basis | cơ sở | ˈbeɪsɪs
    bathe | tắm
    battle | trận chiến | bætl
    beard | râu | bɪəd
    beast | quái thú | biːst
    beat | đánh bại, nhịp
    beautifully | đẹp đẽ | ˈbjuːtɪfəli
    beaver | hải ly | ˈbiːvə
    bedside | bên giường | ˈbedˌsaɪd
    behalf | thay mặt | bɪˈhɑːf
    behave | cư xử
    belief | niềm tin | bɪˈliːf
    beloved | được yêu quý | bɪˈlʌvd
    beneath | bên dưới | bɪˈniːθ
    benefit | lợi ích | ˈbenɪfɪt
    bent | cong | bent
    bet | đặt cược | bet
    bilingual | song ngữ | baɪˈlɪŋɡwəl
    bin | thùng rác | bɪn
    biochemistry | hóa sinh | ˌbaɪəʊˈkemɪstri
    biography | tiểu sử | baɪˈɒɡrəfi
    biology | sinh học | baɪˈɒlədʒi
    bishop | giám mục | ˈbɪʃəp
    bitter | đắng | ˈbɪtə
    bleed | chảy máu | bliːd
    blend | pha trộn | blend
    bless | ban phước | bles
    blessing | phước lành | ˈblesɪŋ
    blind | mù
    blog | nhật ký mạng | blɒɡ
    blogger | người viết blog | ˈblɒɡə
    blush | đỏ mặt | blʌʃ
    boast | khoe khoang | bəʊst
    bold | táo bạo | bəʊld
    boldly | một cách táo bạo | ˈbəʊldli
    bomb | quả bom | bɒm
    bond | mối liên kết | bɒnd
    booking | sự đặt chỗ | ˈbʊkɪŋ
    boom | bùng nổ | buːm
    boot | ủng, giày bốt | buːt
    border | biên giới | ˈbɔːdə
    bore | làm chán | bɔː
    boredom | sự buồn chán | ˈbɔːdəm
    bounce | nảy lên
    bound | nhất định, bị ràng buộc | baʊnd
    bow | cúi chào, cây cung | bəʊ
    boxing | quyền anh | ˈbɒksɪŋ
    bracelet | vòng tay | ˈbreɪslət
    brainstorming | động não
    brass | đồng thau | brɑːs
    bravely | một cách dũng cảm | ˈbreɪvli
    breath | hơi thở | breθ
    breathless | hụt hơi | ˈbreθləs
    breed | giống, nuôi giống | briːd
    breeding | sự nhân giống | ˈbriːdɪŋ
    brick | viên gạch
    brief | ngắn gọn | briːf
    briefly | ngắn gọn | ˈbriːfli
    brightly | sáng rực | ˈbraɪtli
    broad | rộng | brɔːd
    broadcast | chương trình phát sóng | ˈbrɔːdkɑːst
    broccoli | bông cải xanh | ˈbrɒkəli
    bronze | đồng, huy chương đồng | brɒnz
    brotherhood | tình anh em | ˈbrʌðəˌhʊd
    bubble | bong bóng | ˈbʌbəl
    buddy | bạn thân | ˈbʌdi
    builder | thợ xây | ˈbɪldə
    bull | bò đực
    bullet | viên đạn | ˈbʊlɪt
    bulletin | bản tin | ˈbʊlɪtɪn
    bump | va vào
    bunch | chùm, bó | bʌntʃ
    burden | gánh nặng | bɜːdn
    bureau | văn phòng, cục | ˈbjʊrəʊ
    burglar | kẻ trộm | ˈbɜːɡlə
    burning | đang cháy | ˈbɜːnɪŋ
    burst | nổ tung | bɜːst
    bust | ngực tượng, phá sản | bʌst
    butcher | người bán thịt | ˈbʊtʃə
    buyer | người mua | baɪə
    cabbage | bắp cải | ˈkæbɪdʒ
    cabin | cabin, nhà gỗ nhỏ | ˈkæbɪn
    cage | cái lồng | keɪdʒ
    calculation | sự tính toán | ˌkælkjuˈleɪʃn
    calculator | máy tính bỏ túi
    calf | con bê | kɑːf
    caller | người gọi | ˈkɔːlə
    calm | bình tĩnh | kɑːm
    calmness | sự bình tĩnh | ˈkɑːmnəs
    camel | lạc đà | kæml
    campsite | khu cắm trại
    canal | kênh đào | kəˈnæl
    cancel | hủy bỏ | kænsl
    cancer | bệnh ung thư | ˈkænsə
    canned | đóng hộp | kænd
    canteen | căng tin | kænˈtiːn
    capable | có khả năng | ˈkeɪpəbəl
    capacity | sức chứa, năng lực | kəˈpæsɪti
    capsule | viên nang | ˈkæpsjuːl
    capture | bắt giữ | ˈkæpʃəː
    career | sự nghiệp | kəˈrɪə
    careless | bất cẩn | ˈkeəlɪs
    carelessly | một cách bất cẩn | ˈkeələsli
    carelessness | sự bất cẩn | ˈkeələsnəs
    carpet | tấm thảm | ˈkɑːpɪt
    carriage | toa xe, xe ngựa | ˈkærɪdʒ
    carton | hộp giấy | ˈkɑːtən
    cashpoint | máy rút tiền
    casual | thoải mái, thân mật | ˈkæʒəl
    categorise | phân loại
    cattle | gia súc | ˈkætəl
    caution | sự thận trọng | kɔːʃn
    cautious | thận trọng | ˈkɔːʃəs
    cave | hang động | keɪv
    celebrity | người nổi tiếng | sɪˈlebrɪti
    cell | tế bào, phòng giam | sel
    central | trung tâm | sentrl
    certainty | sự chắc chắn | ˈsɜːtnti
    challenging | đầy thử thách | ˈtʃælɪndʒɪŋ
    champion | nhà vô địch | ˈtʃæmpiən
    channel | kênh
    chaos | sự hỗn loạn | keɪɒs
    characterise | mô tả đặc điểm
    characteristic | đặc điểm | ˌkærəktəˈrɪstɪk
    charge | phí, tính phí | tʃɑːdʒ
    chariot | xe chiến mã | ˈtʃæriət
    charity | từ thiện | ˈtʃærɪti
    charm | sức hút | tʃɑːm
    chase | đuổi theo | tʃeɪs
    checkout | quầy thanh toán
    cheerful | vui vẻ | tʃɪəfl
    chemist | dược sĩ, nhà hóa học | ˈkemɪst
    cherish | trân trọng | ˈtʃerɪʃ
    chief | người đứng đầu | tʃiːf
    choir | dàn hợp xướng | kwaɪə
    choke | nghẹn | tʃəʊk
    chronological | theo thứ tự thời gian | ˌkrɒnəˈlɒdʒɪkəl
    chuckle | cười khúc khích | ˈtʃʌkəl
    circular | hình tròn | ˈsɜːkjələ
    circus | rạp xiếc | ˈsɜːkəs
    citizenship | quyền công dân | ˈsɪtɪzənʃɪp
    civil | dân sự | ˈsɪvəl
    civilisation | nền văn minh | ˌsɪvɪlaɪˈzeɪʃən
    classical | cổ điển | ˈklæsɪkl
    classify | phân loại | ˈklæsɪfaɪ
    cliff | vách đá
    climber | người leo núi | ˈklaɪmə
    clinic | phòng khám | ˈklɪnɪk
    clip | kẹp, đoạn phim ngắn | klɪp
    closely | chặt chẽ | ˈkləʊsliː
    coal | than đá | kəʊl
    coastal | ven biển | ˈkəʊstəl
    cod | cá tuyết | kɒd
    coffin | quan tài | ˈkɒfɪn
    collapse | sụp đổ | kəˈlæps
    collar | cổ áo | ˈkɒlə
    columnist | người viết chuyên mục | ˈkɒləmɪst
    combination | sự kết hợp | ˌkɒmbɪˈneɪʃən
    combine | kết hợp | kəmˈbaɪn
    comedian | diễn viên hài | kəˈmiːdiən
    comedy | phim hài, hài kịch | ˈkɒmədi
    comet | sao chổi | ˈkɒmɪt
    comma | dấu phẩy | ˈkɒmə
    command | mệnh lệnh | kəˈmɑːnd
    comment | bình luận | ˈkɒment
    commercial | thương mại | kəˈmɜːʃəl
    commit | phạm phải, cam kết | kəˈmɪt
    commonly | thường thường | ˈkɒmənli
    companion | bạn đồng hành | kəmˈpænjən
    comparison | sự so sánh | kəmˈpærɪsən
    compete | cạnh tranh, thi đấu
    competitive | có tính cạnh tranh | kəmˈpetɪtɪv
    competitor | đối thủ
    complement | sự bổ sung | ˈkɒmpləmənt
    completely | hoàn toàn | kəmˈpliːtli
    complex | phức tạp | ˈkɒmpleks
    complicate | làm phức tạp | ˈkɒmplɪkeɪt
    complicated | phức tạp | ˈkɒmplɪkeɪtɪd
    compliment | lời khen | ˈkɒmplɪmənt
    compose | sáng tác | kəmˈpəʊz
    composition | bài sáng tác, thành phần | ˌkɒmpəˈzɪʃən
    compound | hợp chất, ghép | ˈkɒmpaʊnd
    concentration | sự tập trung | ˌkɒnsənˈtreɪʃən
    concept | khái niệm | ˈkɒnsept
    concerned | lo lắng, có liên quan | kənˈsɜːnd
    conclude | kết luận | kənˈkluːd
    conclusion | kết luận | kənˈkluːʒən
    conduct | hành vi, tiến hành | ˈkɒndʌkt
    confidence | sự tự tin | ˈkɒnfɪdəns
    confirm | xác nhận | kənˈfɜːm
    confirmation | sự xác nhận | ˌkɒnfəˈmeɪʃən
    conflict | xung đột | ˈkɒnflɪkt
    confusing | gây bối rối | kənˈfjuːzɪŋ
    confusion | sự bối rối | kənˈfjuːʒən
    congratulate | chúc mừng
    connect | kết nối | kəˈnekt
    connection | mối liên hệ, kết nối | kəˈnekʃn
    conquer | chinh phục | ˈkɒŋkə
    conscious | có ý thức | ˈkɒnʃəs
    consequently | do đó | ˈkɒnsɪˌkwentli
    conservation | sự bảo tồn | ˌkɑnsəˈveɪʃən
    conservative | bảo thủ | kənˈsɜːvətɪv
    considerable | đáng kể | kənˈsɪdərəbl
    consideration | sự cân nhắc | kənˌsɪdəˈreɪʃən
    consonant | phụ âm | ˈkɒnsənənt
    constantly | liên tục | ˈkɒnstəntli
    constitute | cấu thành | ˈkɒnstɪtjuːt
    constitution | hiến pháp | ˌkɒnstɪˈtjuːʃn
    construction | sự xây dựng | kənˈstrʌkʃən
    consume | tiêu thụ | kənˈsjuːm
    consumer | người tiêu dùng | kənˈsjuːmə
    consumption | sự tiêu thụ | kənˈsʌmpʃən
    contain | chứa đựng | kənˈteɪn
    content | nội dung | ˈkɒntent
    continual | liên tiếp | kənˈtɪnjuəl
    continually | liên tục | kənˈtɪnjuəli
    continuous | liên tục | kənˈtɪnjuːəs
    continuously | liên tục | kənˈtɪnjuəsli
    contrary | trái ngược | ˈkɒntrəri
    contribution | sự đóng góp | ˌkɒntrɪˈbjuːʃən
    controversial | gây tranh cãi | ˌkɒntrəˈvɜːʃəl
    convey | truyền đạt | kənˈveɪ
    convince | thuyết phục | kənˈvɪns
    copyright | bản quyền | ˈkɒpiˌraɪt
    correction | sự sửa lỗi | kəˈrekʃən
    cotton | bông, vải cotton | kɒtn
    cough | ho | kɒf
    council | hội đồng
    counselling | tư vấn
    counter | quầy, chống lại | ˈkaʊntə
    countless | vô số | ˈkaʊntləs
    county | hạt, quận | ˈkaʊnti
    courage | lòng dũng cảm | ˈkʌrɪdʒ
    courageous | dũng cảm | kəˈreɪdʒəs
    courgette | bí ngòi | kʊəˈʒet
    craft | thủ công | krɑːft
    crash | va chạm, sự đổ vỡ | kræʃ
    creator | người sáng tạo | kriːˈeɪtəː
    criminal | tội phạm
    crisis | cuộc khủng hoảng | ˈkraɪsɪs
    critic | nhà phê bình | ˈkrɪtɪk
    critical | quan trọng, phê phán | ˈkrɪtɪkəl
    crop | cây trồng, vụ mùa | krɒp
    crossing | chỗ băng qua | ˈkrɒsɪŋ
    crossroads | ngã tư
    crow | con quạ | krəʊ
    cruel | tàn nhẫn
    crush | nghiền nát | krʌʃ
    cucumber | dưa chuột | ˈkjuːˌkʌmbə
    cultivate | trồng trọt | ˈkʌltɪveɪt
    cultural | thuộc văn hóa | ˈkʌltʃrəl
    cure | phương thuốc | kjɔː
    curious | tò mò | ˈkjʊəriəs
    curiously | một cách tò mò | ˈkjʊəriəsli
    curly | xoăn | ˈkɜːli
    currency | tiền tệ | ˈkʌrənsi
    current | hiện tại | ˈkʌrənt
    currently | hiện nay | ˈkʌrəntli
    curriculum | chương trình học | kəˈrɪkjʊləm
    curtain | rèm cửa | kɜːtn
    curve | đường cong | kɜːv
    cushion | cái đệm | ˈkʊʃən
    customs | hải quan | ˈkʌstəmz
    cycle | chu kỳ, xe đạp | ˈsaɪkəl
    daisy | hoa cúc dại | ˈdeɪzi
    damage | sự thiệt hại | ˈdæmɪdʒ
    damaged | bị hư hỏng | ˈdæmɪdʒd
    damp | ẩm ướt
    dangerously | một cách nguy hiểm
    dare | dám | deə
    darkness | bóng tối | ˈdɑːknəs
    dating | sự hẹn hò | ˈdeɪtɪŋ
    daze | sự choáng váng | deɪz
    dazzle | làm chói mắt | ˈdæzəl
    deadline | hạn chót | ˈdedˌlaɪn
    deadly | chết người | ˈdedli
    deaf | điếc
    dealer | người buôn, người chia bài | ˈdiːlə
    debris | mảnh vụn, đống đổ nát | ˈdebri
    debt | nợ | det
    decision | quyết định | dɪˈsɪʒn
    declaration | lời tuyên bố | ˌdekləˈreɪʃən
    declare | tuyên bố | dɪˈkleə
    decline | sự suy giảm | dɪˈklaɪn
    decrease | sự giảm | dɪˈkriːs
    dedicate | cống hiến, dành tặng | ˈdedɪˌkeɪt
    deed | hành động, việc làm | diːd
    defeat | đánh bại | dɪˈfiːt
    defence | sự phòng thủ | dɪˈfens
    defend | bảo vệ, phòng thủ | dɪˈfend
    defender | hậu vệ, người bảo vệ | dɪˈfendə
    deficiency | sự thiếu hụt | dɪˈfɪʃənsi
    define | định nghĩa | dɪˈfaɪn
    definite | rõ ràng, chắc chắn | ˈdefɪnɪt
    definitely | chắc chắn, nhất định | ˈdefɪnɪtli
    definition | định nghĩa | ˌdefɪˈnɪʃən
    delete | xóa | dɪˈliːt
    delicate | mỏng manh, tinh tế | ˈdelɪkət
    delight | niềm vui thích | dəˈlaɪt
    delighted | vui mừng | dɪˈlaɪtɪd
    delightful | thú vị, dễ chịu | dəˈlaɪtfl
    deliver | giao, chuyển | dɪˈlɪvə
    delivery | sự giao hàng | dɪˈlɪvri
    demand | nhu cầu, yêu cầu | dɪˈmɑːnd
    democratic | dân chủ | ˌdeməˈkrætɪk
    demonstration | cuộc biểu tình, sự trình diễn | demənˈstreɪʃən
    deny | phủ nhận | dɪˈnaɪ
    depart | khởi hành, rời đi | dɪˈpɑːt
    department | phòng ban, khoa | dɪˈpɑːtmnt
    departure | sự khởi hành | dɪˈpɑːtjə
    dependent | phụ thuộc | dɪˈpendənt
    deposit | tiền gửi, tiền đặt cọc | dɪˈpɒzɪt
    depressed | chán nản, buồn bã | dɪˈprest
    depressing | gây buồn chán | dɪˈpresɪŋ
    depression | sự trầm cảm, suy thoái | dɪˈpreʃən
    deprive | tước đoạt | dɪˈpraɪv
    depth | chiều sâu, độ sâu | depθ
    derive | bắt nguồn, thu được | dɪˈraɪv
    deserve | xứng đáng | dɪˈzɜːv
    designer | nhà thiết kế
    desire | sự khao khát, ham muốn | dɪˈzaɪə
    despair | sự tuyệt vọng | dɪˈspeə
    desperate | tuyệt vọng, liều lĩnh | ˈdesprɪt
    despite | mặc dù | dɪˈspaɪt
    destination | nơi đến, điểm đến | destɪˈneɪʃən
    destruction | sự phá hủy | dɪsˈtrʌkʃən
    destructive | phá hoại, hủy diệt | dɪˈstrʌktɪv
    detective | thám tử | dɪˈtektɪv
    determination | quyết tâm | dɪˌtɜːmɪˈneɪʃən
    devastate | tàn phá | ˈdevəsteɪt
    devastating | tàn khốc, hủy diệt
    development | sự phát triển | dɪˈveləpmənt
    device | thiết bị | dɪˈvaɪs
    devotion | sự tận tụy, lòng sùng kính | dɪˈvəʊʃən
    diagram | sơ đồ | ˈdaɪəɡræm
    dial | quay số, mặt số | daɪəl
    dialogue | cuộc đối thoại | ˈdaɪəlɒɡ
    diameter | đường kính | daɪˈæmɪtə
    diaper | tã lót | ˈdaɪpə
    differ | khác nhau | ˈdɪfə
    digital | kỹ thuật số | ˈdɪdʒɪtl
    diligence | sự siêng năng | ˈdɪlɪdʒəns
    dioxide | đioxit | daɪˈɒksaɪd
    directly | trực tiếp | dɪˈrekli
    dirt | bụi bẩn, đất | dɜːt
    disability | khuyết tật | dɪsəˈbɪlɪti
    disable | vô hiệu hóa
    disabled | bị khuyết tật | dɪsˈeɪbəld
    disagreement | sự bất đồng | dɪsəˈɡriːmənt
    disappoint | làm thất vọng | dɪsəˈpɔɪnt
    disappointment | sự thất vọng | ˌdɪsəˈpɔɪntmənt
    disaster | thảm họa | dɪˈzɑːstəː
    disastrous | thảm khốc | dɪˈzɑːstrəs
    disc | đĩa | dɪsk
    discomfort | sự khó chịu | dɪsˈkʌmfət
    discount | giảm giá | dɪˈskaʊnt
    discourage | làm nản lòng | dɪsˈkʌrɪdʒ
    discovery | sự khám phá | dɪˈskʌvri
    discrimination | sự phân biệt đối xử | dɪskrɪmɪˈneɪʃən
    disease | bệnh | dɪˈziːz
    disgusting | kinh tởm | dɪsˈɡʌstɪŋ
    dishwasher | máy rửa bát | ˈdɪʃˌwɒʃə
    dissolve | hòa tan | dɪˈzɒlv
    distance | khoảng cách | dɪstns
    distant | xa xôi
    distinction | sự khác biệt | dɪˈstɪŋkʃən
    distinctly | rõ ràng | dɪˈstɪŋktli
    distribute | phân phát | dɪˈstrɪbjuːt
    distribution | sự phân phối | ˌdɪstrɪˈbjuːʃən
    district | quận, khu vực
    disturbance | sự quấy rầy, náo động | dɪˈstɜːbəns
    dive | lặn | daɪv
    diver | thợ lặn | ˈdaɪvə
    diverse | đa dạng | daɪˈvɜːs
    divine | thiêng liêng | dɪˈvaɪn
    diving | môn lặn | ˈdaɪvɪŋ
    divorced | đã ly hôn | dɪˈvɔːst
    doc | bác sĩ | dɒk
    document | tài liệu | ˈdɒkjʊmənt
    documentary | phim tài liệu | ˌdɒkjʊˈmentri
    dot | dấu chấm | dɒt
    downward | hướng xuống | ˈdaʊnwəd
    doze | ngủ gật | doʊz
    dozen | tá, mười hai | ˈdʌzən
    drag | kéo lê | dræɡ
    dramatic | kịch tính | drəˈmætɪk
    drown | chết đuối
    dude | anh bạn, gã | duːd
    dull | buồn tẻ, nhạt nhẽo | dʌl
    dump | đổ bỏ, bãi rác | dʌmp
    dustbin | thùng rác | ˈdʌstbɪn
    dusty | đầy bụi | ˈdʌsti
    duty | nhiệm vụ, bổn phận | ˈdjuːti
    duvet | chăn lông vũ | duːˈveɪ
    dynasty | triều đại | ˈdɪnəsti
    eager | háo hức | ˈiːɡə
    eagerness | sự háo hức | ˈiːɡənəs
    earache | đau tai | ˈɪəreɪk
    earnest | nghiêm túc, tha thiết | ˈɜːnɪst
    eastern | phía đông | ˈiːstən
    easygoing | dễ tính
    eco | sinh thái | ˈiːkəʊ
    ecological | thuộc sinh thái | ˌiːkəˈlɒdʒɪkl
    ecology | sinh thái học | ɪˈkɒlədʒi
    economic | thuộc kinh tế | ˌiːkəˈnɒmɪk
    economics | kinh tế học | ˌiːkəˈnɒmɪks
    economy | nền kinh tế | ɪˈkɒnəmi
    ecosystem | hệ sinh thái | ˈiːkəʊˌsɪstəm
    ecstasy | sự ngây ngất | ˈekstəsi
    edge | cạnh, mép | edʒ
    edition | ấn bản | ɪˈdɪʃn
    educate | giáo dục | ˈedʒʊˌkeɪt
    effective | hiệu quả
    efficiency | hiệu suất | ɪˈfɪʃənsi
    elbow | khuỷu tay | ˈelbəʊ
    election | cuộc bầu cử | ɪˈlekʃn
    electrical | thuộc điện | ɪˈlektrɪkəl
    electricity | điện | ˌiːlekˈtrɪsɪti
    electron | điện tử | ɪˈlektrɒn
    electronic | điện tử | ˌelekˈtrɒnɪk
    eliminate | loại bỏ | ɪˈlɪmɪneɪt
    embarrass | làm bối rối | ɪmˈbærəs
    embarrassed | xấu hổ, bối rối | ɪmˈbærəst
    embarrassment | sự bối rối, xấu hổ | ɪmˈbærəsmənt
    emerge | nổi lên, xuất hiện | ɪˈmɜːdʒ
    emotion | cảm xúc | ɪˈməʊʃən
    emotional | xúc động | ɪˈməʊʃənəl
    emotionally | về mặt cảm xúc | ɪˈməʊʃənəli
    emperor | hoàng đế | ˈemprə
    emphasis | sự nhấn mạnh | ˈemfəsɪs
    empire | đế chế | ˈempaɪə
    employment | việc làm | ɪmˈplɔɪmənt
    enable | cho phép, giúp có thể | ɪˈneɪbəl
    enclose | bao quanh, đính kèm | ɪnˈkləʊz
    encounter | cuộc chạm trán, gặp phải | ɪnˈkaʊntə
    encouragement | sự khích lệ | ɪnˈkʌrɪdʒmənt
    encouraging | đáng khích lệ | ɪnˈkʌrɪdʒɪŋ
    encyclopaedia | bách khoa toàn thư | ɪnˌsaɪkləˈpidiə
    endanger | gây nguy hiểm | enˈdeɪndʒə
    endless | vô tận | ˈendlɪs
    endure | chịu đựng | ɪnˈdʒʊə
    enemy | kẻ thù | ˈenəmi
    engage | thu hút, tham gia | ɪnˈɡeɪdʒ
    engaged | đã đính hôn, bận | ɪnˈɡeɪdʒd
    engineering | kỹ thuật | ˌenʒɪˈnɪərɪŋ
    enjoyable | thú vị | enˈdʒɔɪəbl
    enjoyment | sự thích thú | ɪnˈdʒɔɪmənt
    enquiry | câu hỏi, sự thẩm tra | ɪnˈkwaɪəri
    enrich | làm giàu thêm | ɪnˈrɪtʃ
    ensure | đảm bảo | ɪnˈʃɔː
    entertain | giải trí, chiêu đãi | ˌentəˈteɪn
    entertainer | nghệ sĩ giải trí | ˌentəˈteɪnə
    enthusiasm | sự nhiệt tình | ɪnˈθuziæzəm
    enthusiast | người đam mê | ɪnˈθuːziˌæst
    enthusiastic | nhiệt tình | ɪnˌθjuːzɪˈæstɪk
    entire | toàn bộ | ɪnˈtaɪə
    entirely | hoàn toàn | ɪnˈtaɪəli
    entry | lối vào, mục nhập | ˈentri
    environmental | thuộc môi trường | ɪnˌvaɪrəˈmentəl
    environmentalist | nhà bảo vệ môi trường
    equal | bằng nhau, ngang bằng
    equality | sự bình đẳng | ɪˈkwɒlɪti
    equally | một cách bằng nhau
    era | kỷ nguyên | ˈɪərə
    essence | bản chất | ˈesəns
    essential | thiết yếu | ɪˈsenʃəl
    establishment | sự thành lập | ɪˈstæblɪʃmənt
    eternal | vĩnh cửu | ɪˈtɜːnl
    eternity | sự vĩnh hằng | ɪˈtɜːnɪti
    evenly | đồng đều | ˈiːvənli
    eventually | cuối cùng | ɪˈventʃuːəli
    evident | hiển nhiên | ˈevɪdənt
    exact | chính xác | ɪɡˈzækt
    examination | kỳ thi, sự kiểm tra | ɪɡˌzæmɪˈneɪʃən
    examine | kiểm tra, xem xét | ɪɡˈzæmɪn
    examiner | giám khảo
    excellence | sự xuất sắc | ˈeksələns
    excess | sự dư thừa | ˈekses
    excitedly | một cách hào hứng
    excitement | sự phấn khích | ɪkˈsaɪtmənt
    exclusive | độc quyền, riêng biệt | ɪkˈsklusɪv
    exhausted | kiệt sức | ɪɡˈzɔːstɪd
    existence | sự tồn tại
    exit | lối ra | ˈeksɪt
    expand | mở rộng | ɪkˈspænd
    expense | chi phí | ɪkˈspens
    experienced | có kinh nghiệm | ɪkˈspɪərɪənst
    experiment | thí nghiệm | ɪkˈsperɪmənt
    exploration | sự thám hiểm
    explosion | vụ nổ | ɪkˈspləʊʒən
    expose | phơi bày | ɪkˈspəʊz
    extend | kéo dài, mở rộng | ekˈstend
    extensively | rộng rãi | ɪkˈstensɪvli
    extent | mức độ, phạm vi | ɪkˈstent
    extinct | tuyệt chủng | ɪkˈstɪŋkt
    extinction | sự tuyệt chủng | ɪkˈstɪŋkʃən
    extreme | cực độ | ɪkˈstriːm
    eyesight | thị lực
    facility | cơ sở vật chất | fəˈsɪlɪti
    fade | phai nhạt | feɪd
    failure | sự thất bại | ˈfeɪljə
    faint | mờ nhạt, ngất xỉu | feɪnt
    faithful | trung thành | feɪθfl
    fake | giả | feɪk
    fallen | đã ngã, sa ngã | ˈfɔːlən
    fantasy | sự tưởng tượng, giả tưởng
    faraway | xa xôi | ˈfɑrəweɪ
    farewell | lời chia tay | feəˈwel
    farming | nghề nông | ˈfɑːmɪŋ
    farmland | đất nông nghiệp | ˈfɑːmlænd
    farther | xa hơn | ˈfɑːðə
    farthest | xa nhất | ˈfɑːðɪst
    fashionable | hợp thời trang | ˈfæʃənəbl
    fasten | buộc chặt, cài | fɑːsn
    favourable | thuận lợi | ˈfeɪvrəbəl
    fax | bản fax | fæks
    feast | bữa tiệc | fiːst
    fellow | người bạn, đồng nghiệp | ˈfeləʊ
    ferry | phà | ˈferi
    festive | thuộc lễ hội | ˈfestɪv
    fetch | đi lấy | fetʃ
    feverishly | một cách cuống cuồng | ˈfiːvərɪʃli
    fifth | thứ năm | fɪfθ
    filling | nhân (bánh), chất trám
    filter | bộ lọc | ˈfɪltə
    finance | tài chính | fɪˈnæns
    financial | thuộc tài chính | faɪˈnænʃəl
    finding | phát hiện | ˈfaɪndɪŋ
    finger | ngón tay | ˈfɪŋɡəː
    firefighter | lính cứu hỏa | ˈfaɪəˌfaɪtə
    firework | pháo hoa
    firm | chắc chắn, công ty | fɜːm
    firmly | một cách chắc chắn | ˈfɜːmli
    fitness | thể lực | ˈfɪtnəs
    flash | tia sáng, lóe lên | flæʃ
    flavour | hương vị
    flock | đàn, bầy | flɒk
    flow | dòng chảy | fləʊ
    flu | bệnh cúm | fluː
    fluent | trôi chảy | ˈfluːənt
    fluently | một cách trôi chảy
    flunk | thi trượt | flʌŋk
    flute | sáo | flut
    fold | gấp | fəʊld
    folk | dân gian, người | fəʊk
    fond | yêu thích | fɒnd
    fondness | sự yêu mến | ˈfɒndnəs
    foolish | ngốc nghếch | ˈfuːlɪʃ
    forbidden | bị cấm | fəˈbɪdən
    forecast | dự báo | ˈfɔːkɑːst
    forehead | trán | ˈfɔːhed
    forgive | tha thứ | fəˈɡɪv
    formal | trang trọng | ˈfɔːməl
    formally | một cách chính thức | ˈfɔːməli
    format | định dạng | ˈfɔːmæt
    former | trước đây, cựu | ˈfɔːmə
    formula | công thức | ˈfɔːmjʊlə
    forth | về phía trước | fɔːθ
    fortnight | hai tuần | ˈfɔːtnaɪt
    fortunate | may mắn | ˈfɔːtʃənɪt
    foundation | nền móng, quỹ | ˌfaʊnˈdeɪʃən
    fountain | đài phun nước | ˈfaʊntɪn
    fragment | mảnh vỡ | ˈfræɡmənt
    freely | tự do | ˈfriːli
    freezer | tủ đông | ˈfriːzə
    freezing | lạnh cóng | ˈfriːzɪŋ
    frequent | thường xuyên | ˈfriːkwənt
    frequently | thường xuyên | ˈfriːkwəntli
    freshman | sinh viên năm nhất | ˈfreʃmən
    friendliness | sự thân thiện | ˈfrendlinəs
    fright | sự sợ hãi | fraɪt
    frost | sương giá | frɒst
    frozen | đóng băng | ˈfrəʊzən
    frustrated | bực bội, nản lòng | frʌˈstreɪtɪd
    frustration | sự bực bội
    fuel | nhiên liệu
    fund | quỹ | fʌnd
    funeral | đám tang | ˈfjuːnərəl
    fur | lông thú | fɜː
    furnish | trang bị nội thất | ˈfɜːnɪʃ
    furthermore | hơn nữa | ˈfɜːðəˌmɔː
    furthest | xa nhất | ˈfɜːðɪst
    fuss | sự ầm ĩ, làm rối lên | fʌs
    gain | đạt được, lợi ích | ɡeɪn
    gall | sự trơ tráo | ɡɔːl
    gallon | ga-lông | ˈɡælən
    gap | khoảng trống | ɡæp
    gardening | làm vườn | ˈɡɑːdənɪŋ
    garment | quần áo | ˈɡɑːmənt
    gee | ôi chà | dʒiː
    gene | gen | dʒiːn
    general | chung, tướng | ˈdʒenrəl
    generally | nói chung | ˈdʒenrəli
    generate | tạo ra | ˈdʒenəreɪt
    genetic | thuộc di truyền
    genetically | về mặt di truyền
    genetics | di truyền học | dʒəˈnetɪks
    gentleman | quý ông
    geographical | thuộc địa lý | dʒiəˈɡræfɪkl
    geography | địa lý | dʒiˈɒɡrəfi
    geology | địa chất học | dʒiˈɒlədʒi
    gesture | cử chỉ | ˈdʒestʃə
    giant | khổng lồ
    gifted | có năng khiếu | ˈɡɪftɪd
    giggle | cười khúc khích | ɡɪɡl
    ginger | gừng | ˈdʒɪndʒə
    glance | liếc nhìn | ɡlɑːns
    glide | lướt
    glimpse | cái nhìn thoáng qua | ɡlɪms
    glint | tia lấp lánh | ɡlɪnt
    global | toàn cầu | ˈɡləʊbəl
    glorious | vinh quang, huy hoàng | ˈɡlɔːriəs
    glory | vinh quang | ˈɡlɔːri
    goalkeeper | thủ môn | ˈɡəʊlˌkiːpə
    goddess | nữ thần | ˈɡɒdes
    golfer | người chơi gôn | ˈɡɒlfə
    goodness | lòng tốt | ˈɡʊdnəs
    goods | hàng hóa | ɡʊdz
    gorgeous | lộng lẫy | ˈɡɔːdʒəs
    gorilla | khỉ đột | ɡəˈrɪlə
    gossip | chuyện phiếm | ˈɡɒsɪp
    govern | cai trị | ˈɡʌvən
    governor | thống đốc | ˈɡʌvnə
    gown | áo choàng, váy dài | ɡaʊn
    grab | chộp lấy | ɡræb
    graceful | duyên dáng | ˈɡreɪsfʊl
    graduation | lễ tốt nghiệp | ˌɡrædjuˈeɪʃən
    grant | khoản tài trợ, cấp cho | ɡrɑːnt
    graph | biểu đồ | ɡræf
    graphic | đồ họa, sinh động | ˈɡræfɪk
    graphics | đồ họa | ˈɡræfɪks
    gratitude | lòng biết ơn | ˈɡrætɪtjuːd
    grave | ngôi mộ | ɡreɪv
    gravy | nước sốt thịt | ˈɡreɪvi
    greenhouse | nhà kính | ˈɡriːnhaʊs
    greeting | lời chào | ˈɡriːtɪŋ
    grill | nướng, vỉ nướng | ɡrɪl
    groom | chú rể | ɡruːm
    grouping | nhóm, sự phân nhóm | ˈɡruːpɪŋ
    growth | sự tăng trưởng | ɡrəʊθ
    guidance | sự hướng dẫn | ɡaɪdns
    guide | hướng dẫn viên
    guilt | tội lỗi | ɡɪlt
    guilty | có tội | ˈɡɪlti
    guitarist | người chơi ghi-ta | ɡɪˈtɑrɪst
    gym | phòng tập thể dục | dʒɪm
    gymnastics | thể dục dụng cụ | dʒɪmˈnæstɪks
    habitat | môi trường sống
    hairdresser | thợ làm tóc
    hairdryer | máy sấy tóc
    handball | bóng ném
    handkerchief | khăn tay | ˈhæŋkəːtʃɪf
    handshake | cái bắt tay
    handwriting | chữ viết tay | ˈhændraɪtɪŋ
    handy | tiện dụng | ˈhændi
    hang | treo | hæŋ
    hanging | đang treo | ˈhæŋɪŋ
    harbour | bến cảng
    hardship | sự gian khổ | ˈhɑːdˌʃɪp
    harness | dây cương, tận dụng | ˈhɑːnəs
    hasty | vội vàng | ˈheɪsti
    hatch | nở, cửa sập | hætʃ
    hatred | lòng căm ghét | ˈheɪtrɪd
    haunt | ám ảnh | hɔːnt
    haven | nơi trú ẩn | ˈheɪvən
    hazard | mối nguy hiểm | ˈhæzəd
    headline | tiêu đề | ˈhedlaɪn
    heal | chữa lành | hiːl
    healing | sự chữa lành | ˈhiːlɪŋ
    hearing | thính giác | ˈhɪərɪŋ
    hearted | có tấm lòng | ˈhɑːtɪd
    hearty | nồng hậu, thịnh soạn | ˈhɑːti
    heater | máy sưởi | ˈhiːtə
    heaven | thiên đường | ˈhevən
    heavenly | thuộc thiên đường | ˈhevənli
    heel | gót chân | hiːl
    height | chiều cao
    helpless | bất lực | ˈhelplɪs
    herd | bầy, đàn | hɜːd
    hesitate | do dự | ˈhezɪteɪt
    hidden | ẩn giấu | hɪdn
    highlight | làm nổi bật | ˈhaɪlaɪt
    highly | rất, ở mức cao | ˈhaɪli
    hip | hông | hɪp
    hire | thuê | haɪə
    historian | nhà sử học | hɪˈstɔːrɪən
    historic | có ý nghĩa lịch sử | hɪˈstɒrɪk
    historical | thuộc lịch sử | hɪˈstɒrɪkəl
    holy | thiêng liêng | ˈhəʊli
    homeless | vô gia cư
    honest | trung thực | ˈɒnɪst
    honestly | thành thật | ˈɒnɪstli
    honesty | sự trung thực | ˈɒnɪsti
    honeymoon | tuần trăng mật | ˈhʌniˌmuːn
    hop | nhảy lò cò | hɒp
    hopeful | đầy hy vọng | həʊpfl
    hopefully | hy vọng là | ˈhəʊpfəli
    hopeless | vô vọng | ˈhəʊplɪs
    horn | sừng, còi | hɔːn
    horrible | khủng khiếp | ˈhɒrɪbəl
    horrify | làm kinh hoàng | ˈhɒrɪfaɪ
    hostel | nhà nghỉ, ký túc xá | ˈhɒstəl
    household | hộ gia đình | ˈhaʊshəʊld
    housework | việc nhà | ˈhaʊsˌwɜːk
    huge | khổng lồ | hjuːdʒ
    humanity | nhân loại
    humid | ẩm ướt | ˈhjuːmɪd
    humorous | hài hước | ˈhjuːmərəs
    humour | sự hài hước | ˈhjuːmə
    hunger | cơn đói | ˈhʌŋɡə
    hunt | săn
    hurriedly | vội vã | ˈhʌrɪdli
    hut | túp lều | hʌt
    idiom | thành ngữ | ˈɪdiəm
    idol | thần tượng | aɪdl
    ignore | phớt lờ | ɪɡˈnɔː
    illegally | một cách bất hợp pháp | ɪˈliːɡəli
    illness | bệnh tật | ˈɪlnəs
    illuminate | chiếu sáng | ɪˈlumɪneɪt
    imaginary | tưởng tượng | ɪˈmædʒɪnəri
    imitate | bắt chước
    immediate | tức thì | ɪˈmiːdɪət
    immediately | ngay lập tức | ɪˈmiːdiətli
    immigrate | nhập cư | ˈɪmɪɡreɪt
    immigration | sự nhập cư | ˌɪmɪˈɡreɪʃən
    impair | làm suy yếu | ɪmˈpeə
    impression | ấn tượng | ɪmˈpreʃn
    impressive | ấn tượng | ɪmˈpresɪv
    improper | không phù hợp | ɪmˈprɒpə
    improvement | sự cải thiện | ɪmˈpruːvmənt
    incident | sự cố | ˈɪnsɪdənt
    including | bao gồm | ɪnˈkluːdɪŋ
    income | thu nhập | ˈɪnˌkʌm
    inconvenient | bất tiện | ˌɪnkənˈviːniənt
    incorrect | không đúng | ˌɪnkəˈrekt
    increasingly | ngày càng
    incredible | không thể tin nổi | ɪŋˈkredɪbəl
    incredibly | cực kỳ | ɪŋˈkredɪbli
    independent | độc lập | ˌɪndɪˈpendənt
    indirect | gián tiếp | ˌɪndaɪˈrekt
    indirectly | một cách gián tiếp | ˌɪndɪˈrekli
    individual | cá nhân | ɪndɪˈvɪdʒʊəl
    indoors | trong nhà | ɪnˈdɔːz
    industrial | thuộc công nghiệp | ɪnˈdʌstriəl
    industry | ngành công nghiệp | ˈɪndəstri
    infection | sự nhiễm trùng | ɪnˈfekʃən
    infinitive | động từ nguyên mẫu | ɪnˈfɪnɪtɪv
    inform | thông báo | ɪnˈfɔːm
    informative | nhiều thông tin | ɪnˈfɔːmətɪv
    ingredient | nguyên liệu
    inhabitant | cư dân | ɪnˈhæbɪtənt
    inhale | hít vào | ɪnˈheɪl
    initial | ban đầu | ɪˈnɪʃəl
    initially | ban đầu | ɪˈnɪʃəli
    inject | tiêm | ɪnˈdʒekt
    injury | chấn thương | ˈɪndʒəri
    ink | mực | ɪŋk
    innermost | sâu thẳm nhất
    innocent | vô tội | ˈɪnəsənt
    innovator | người đổi mới | ˈɪnəˌveɪtər
    insane | điên rồ | ɪnˈseɪn
    inscribe | khắc, ghi | ɪnˈskraɪb
    inscription | dòng chữ khắc | ɪnˈskrɪpʃən
    insight | sự thấu hiểu | ˈɪnsaɪt
    insist | khăng khăng | ɪnˈsɪst
    inspection | sự kiểm tra | ɪnˈspekʃən
    inspire | truyền cảm hứng | ɪnˈspaɪə
    instal | cài đặt
    instance | ví dụ, trường hợp | ˈɪnstəns
    institute | viện | ˈɪnstɪtjuːt
    instruction | hướng dẫn | ɪnˈstrʌkʃən
    instructor | người hướng dẫn
    insurance | bảo hiểm | ɪnˈʃɔːrəns
    intend | dự định | ɪnˈtend
    intense | mãnh liệt | ɪnˈtens
    intensive | chuyên sâu | ɪnˈtensɪv
    intention | ý định | ɪnˈtenʃn
    intentionally | cố ý | ɪnˈtenʃənəli
    interact | tương tác
    interaction | sự tương tác | ˌɪntəˈrækʃən
    intermediate | trung cấp | ɪntəˈmidiət
    intermission | giờ nghỉ giải lao
    internal | bên trong, nội bộ | ɪnˈtɜːnəl
    internationally | trên phạm vi quốc tế
    interrupt | ngắt lời, làm gián đoạn | ˌɪntəˈrʌpt
    interval | khoảng thời gian | ˈɪntəvəl
    interviewee | người được phỏng vấn | ˌɪntəvjuːˈiː
    introduction | lời giới thiệu | ˌɪntrəˈdʌkʃn
    invasion | cuộc xâm lược | ɪnˈveɪʒən
    invest | đầu tư | ɪnˈvest
    investigation | cuộc điều tra | ɪnˌvestɪˈɡeɪʃən
    invitation | lời mời | ɪnvɪˈteɪʃən
    involuntarily | một cách vô tình | ɪnˈvɒləntrɪli
    involve | liên quan, bao gồm | ɪnˈvɒlv
    involved | có liên quan | ɪnˈvɒlvd
    iron | sắt, bàn ủi | aɪən
    ironing | việc ủi đồ
    irregular | bất thường, không đều | ɪˈreɡjʊlə
    irritate | làm bực mình | ˈɪrɪˌteɪt
    isle | hòn đảo nhỏ | aɪl
    isolation | sự cô lập | ˌaɪsəˈleɪʃən
    ivory | ngà voi | ˈaɪvri
    jade | ngọc bích | dʒeɪd
    jail | nhà tù | dʒeɪl
    jar | lọ, hũ | dʒɑː
    jazz | nhạc jazz | dʒæz
    jealous | ghen tị | ˈdʒeləs
    jewel | đá quý | ˈdʒuːəl
    jog | chạy bộ chậm | dʒɒɡ
    jogging | chạy bộ | ˈdʒɒɡɪŋ
    joint | khớp, chung | dʒɔɪnt
    journal | tạp chí, nhật ký | ˈdʒɜːnəl
    journalist | nhà báo | ˈdʒɜːnəlɪst
    judgement | sự phán xét | ˈdʒʌdʒmənt
    jug | bình, cái bình | dʒʌɡ
    juicy | mọng nước | ˈdʒuːsi
    jumper | áo len chui đầu | ˈdʒʌmpə
    justice | công lý | ˈdʒʌstɪs
    keyboard | bàn phím | ˈkiːbɔːd
    killing | vụ giết người | ˈkɪlɪŋ
    kindness | lòng tốt | ˈkaɪndnəs
    kitten | mèo con | ˈkɪtən
    knit | đan len | nɪt
    lab | phòng thí nghiệm | læːb
    laboratory | phòng thí nghiệm | ləˈbɒrətri
    lamb | cừu non | læm
    landlord | chủ nhà | ˈlændlɔːd
    largely | phần lớn | ˈlɑːdʒli
    lasting | lâu dài | ˈlɑːstɪŋ
    latecomer | người đến muộn | ˈleɪtˌkʌmə
    lately | gần đây | ˈleɪtli
    launch | phóng, ra mắt | lɔːntʃ
    lawful | hợp pháp | lɔːfl
    lay | đặt, để | leɪ
    layer | lớp | leɪə
    leadership | khả năng lãnh đạo | ˈliːdəʃɪp
    leading | hàng đầu | ˈliːdɪŋ
    league | liên đoàn, giải đấu | liːɡ
    lean | gầy, nghiêng người | liːn
    leap | nhảy vọt | lɪip
    lecture | bài giảng | ˈlektʃə
    legal | hợp pháp | ˈliːɡəl
    legally | một cách hợp pháp | ˈliːɡəli
    length | chiều dài | leŋθ
    lessen | giảm bớt | ˈlesən
    lettuce | rau diếp | ˈletɪs
    liar | kẻ nói dối | laɪə
    liberate | giải phóng | ˈlɪbəreɪt
    liberation | sự giải phóng | ˌlɪbəˈreɪʃən
    librarian | thủ thư | laɪˈbreəriən
    lifeguard | nhân viên cứu hộ
    lifelong | suốt đời | ˈlaɪflɔːŋ
    lift | nâng lên, thang máy | lɪft
    lighter | bật lửa | ˈlaɪtə
    lightly | nhẹ nhàng | ˈlaɪtli
    lightning | tia chớp
    likeness | sự giống nhau | ˈlaɪknəs
    limit | giới hạn
    limitation | sự hạn chế | lɪmɪˈteɪʃən
    limited | có hạn | ˈlɪmɪtɪd
    limp | đi khập khiễng | lɪmp
    link | liên kết | lɪŋk
    liquid | chất lỏng | ˈlɪkwɪd
    literary | thuộc văn học
    literature | văn học | ˈlɪtrətʃə
    liver | gan | ˈlɪvə
    loaf | ổ bánh mì | ləʊf
    locate | xác định vị trí | ləˈkeɪt
    location | vị trí | ləʊˈkeɪʃən
    lodge | nhà nghỉ, trọ | lɒdʒ
    log | khúc gỗ, nhật ký | lɒɡ
    logic | logic | ˈlɒdʒɪk
    logo | biểu tượng | ˈləʊɡəʊ
    lorry | xe tải | ˈlɒri
    loss | sự mất mát | lɒs
    lottery | xổ số | ˈlɒtəri
    loud | ồn ào, to | laʊd
    loudspeaker | loa | laʊdˈspiːkə
    lovingly | một cách âu yếm
    loyal | trung thành | lɔɪəl
    loyalty | lòng trung thành | ˈlɔɪəlti
    luggage | hành lý | ˈlʌɡɪdʒ
    lung | phổi | lʌŋ
    luxury | sự xa hoa | ˈlʌkʃəri
    magical | kỳ diệu | ˈmædʒɪkəl
    magician | ảo thuật gia | məˈdʒɪʃən
    magnificent | tráng lệ | mæɡˈnɪfəsənt
    mailbox | hộp thư | ˈmeɪlbɑks
    main | chính | meɪn
    maintain | duy trì | meɪnˈteɪn
    maintenance | sự bảo trì | ˈmeɪntnəns
    majority | đa số | məˈdʒɒrɪti
    management | sự quản lý | ˈmænɪdʒmənt
    mankind | nhân loại | mænˈkaɪnd
    maple | cây phong | meɪpl
    marble | đá cẩm thạch, bi | ˈmɑːbəl
    march | diễu hành | mɑːtʃ
    marine | thuộc biển
    marked | rõ rệt | mɑːkt
    marriage | hôn nhân | ˈmærɪdʒ
    mash | nghiền nát | mæʃ
    mass | khối lượng, đại chúng | mæs
    massive | đồ sộ | ˈmæsɪv
    mathematician | nhà toán học | ˌmæθməˈtɪʃən
    mathematics | toán học | mæθˈmætɪks
    maximum | tối đa | ˈmæksɪməm
    mayor | thị trưởng | meə
    meaningful | có ý nghĩa | ˈmiːnɪŋfl
    meanwhile | trong khi đó | ˈmiːnwaɪl
    measure | đo lường | ˈmeʒə
    measurement | phép đo | ˈmeʒəmənt
    mechanic | thợ máy | mɪˈkænɪk
    mechanical | cơ khí, máy móc | məˈkænɪkəl
    meditate | thiền định | ˈmedɪˌteɪt
    meditation | sự thiền định | medɪˈteɪʃn
    medium | trung bình, vừa | ˈmiːdiəm
    melt | tan chảy | melt
    membership | tư cách thành viên
    memorable | đáng nhớ | ˈmemrəbl
    memorise | ghi nhớ
    mend | sửa chữa | mend
    mental | thuộc tinh thần | ˈmentəl
    mentally | về mặt tinh thần | ˈmentəli
    merchant | thương nhân | ˈmɜːtʃənt
    mere | chỉ là | mɪə
    merely | chỉ đơn thuần | ˈmɪəli
    mess | sự bừa bộn | mes
    messy | bừa bộn | ˈmesi
    mild | nhẹ, ôn hòa | maɪld
    mile | dặm | maɪl
    mineral | khoáng chất | ˈmɪnərəl
    minimise | giảm thiểu
    minimum | tối thiểu | ˈmɪnɪməm
    minor | nhỏ, thứ yếu | ˈmaɪnə
    minority | thiểu số | maɪˈnɒrɪti
    minus | trừ, dấu trừ | ˈmaɪnəs
    miracle | phép màu
    mischief | trò nghịch ngợm | ˈmɪsˌtʃiːf
    miserable | khổ sở | ˈmɪzrəbəl
    misery | nỗi khốn khổ | ˈmɪzrɪ
    mislead | đánh lừa | mɪsˈliːd
    mission | nhiệm vụ | ˈmɪʃən
    misty | có sương mù | ˈmɪsti
    misunderstanding | sự hiểu lầm | ˌmɪsʌndəˈstændɪŋ
    modal | động từ khuyết thiếu | ˈməʊdəl
    modem | bộ điều giải | ˈməʊdəm
    moderate | vừa phải | ˈmɒdərət
    modify | sửa đổi | ˈmɒdɪfaɪ
    moisture | độ ẩm | ˈmɔɪstʃə
    molecule | phân tử | ˈmɒlɪkjuːl
    monitor | màn hình, giám sát | ˈmɒnɪtə
    monk | nhà sư | mʌŋk
    monster | quái vật | ˈmɒnstə
    monthly | hàng tháng | ˈmʌnθli
    monument | đài tưởng niệm | ˈmɒnjʊmənt
    moral | đạo đức, bài học | ˈmɒrəl
    moreover | hơn nữa | mɔːˈrəʊvə
    mosquito | con muỗi | mɒˈskiːtəʊ
    moss | rêu | mɒs
    motherland | tổ quốc | ˈmʌðəlænd
    motionless | bất động | ˈməʊʃənles
    motivate | thúc đẩy | ˈməʊtɪveɪt
    motivation | động lực | ˈməʊtɪveɪʃən
    motive | động cơ | ˈməʊtɪv
    motor | động cơ | ˈməʊtə
    motorcycle | xe máy | ˈməʊtəˌsaɪkəl
    motto | phương châm | ˈmɒtəʊ
    mount | leo lên, ngọn núi | maʊnt
    mountaintop | đỉnh núi
    mourn | thương tiếc | mɔːn
    movement | sự chuyển động, phong trào | ˈmuːvmənt
    mud | bùn
    mule | con la | mjuːl
    murderer | kẻ giết người | ˈmɜːdərə
    muscle | cơ bắp | ˈmʌsəl
    mustard | mù tạt | ˈmʌstəd
    mutual | lẫn nhau | ˈmjuːtʃuəl
    myth | thần thoại | mɪθ
    nail | móng tay, đinh | neɪl
    nap | giấc ngủ ngắn | næp
    narrate | kể lại | nəˈreɪt
    narrative | bài tường thuật | ˈnærətɪv
    narrow | hẹp | ˈnærəʊ
    nasty | khó chịu, tồi tệ | ˈnɑːsti
    nationalist | người theo chủ nghĩa dân tộc
    naturally | một cách tự nhiên | ˈnætʃrəli
    nearby | gần đó | ˌnɪəˈbaɪ
    necklace | vòng cổ | ˈneklɪs
    nectar | mật hoa | ˈnektə
    negotiation | cuộc đàm phán | nɪˌɡəʊʃiˈeɪʃən
    neighbourhood | khu phố | ˈneɪbəhʊd
    nephew | cháu trai | ˈnevju
    nervousness | sự lo lắng
    ness | mũi đất | nes
    network | mạng lưới | ˈnetwɜːk
    neutral | trung lập | ˈnjuːtrəl
    nevertheless | tuy nhiên | ˌnevəðəˈles
    newborn | mới sinh
    newcomer | người mới đến | ˈnjuːkʌmə
    newly | mới đây | ˈnjuːli
    nickname | biệt danh | ˈnɪkneɪm
    niece | cháu gái | niːs
    nightlife | cuộc sống về đêm | ˈnaɪtˌlaɪf
    nod | gật đầu | nɒd
    noisily | ồn ào
    none | không ai, không cái nào | nʌn
    nonetheless | tuy vậy | ˌnʌnðəˈles
    nonsense | vô nghĩa | ˈnɒnsəns
    nor | cũng không | nɔː
    normally | thông thường | ˈnɔːməli
    northeast | đông bắc
    northeastern | thuộc đông bắc | ˌnɔːˈθiːstn
    northern | phía bắc | ˈnɔːðən
    northwest | tây bắc | nɔːθˈwest
    northwestern | thuộc tây bắc | nɔːθˈwestən
    noticeable | đáng chú ý | ˈnəʊtɪsəbl
    noticeboard | bảng thông báo
    notion | khái niệm | ˈnəʊʃən
    notorious | khét tiếng | nəˈtɔːrɪəs
    novelist | tiểu thuyết gia | ˈnɒvəlɪst
    nowhere | không nơi nào | ˈnəʊweə
    nuclear | hạt nhân | ˈnjuːklɪə
    nucleus | nhân, hạt nhân | ˈnjuːkliəs
    numerous | nhiều, đông đảo | ˈnjuːmərəs
    nutrient | chất dinh dưỡng | ˈnjuːtriənt
    nutrition | dinh dưỡng | njuːˈtrɪʃən
    nutritious | bổ dưỡng | njuːˈtrɪʃəs
    object | đồ vật | ˈɒbdʒekt
    objection | sự phản đối | əbˈdʒekʃən
    observation | sự quan sát | ˌɒbzəˈveɪʃn
    observe | quan sát | əbˈzɜːv
    obtain | đạt được | əbˈteɪn
    obvious | rõ ràng | ˈɒvɪəs
    obviously | rõ ràng là | ˈɒviəsli
    occasion | dịp | əˈkeɪʒən
    occasional | thỉnh thoảng | əˈkeɪʒnəl
    occasionally | thỉnh thoảng | əˈkeɪʒənəli
    occupy | chiếm giữ | ˈɒkjʊpaɪ
    occur | xảy ra | əˈkɜː
    offensive | xúc phạm, tấn công
    officially | một cách chính thức | əˈfɪʃli
    oily | nhiều dầu | ˈɔɪli
    oneself | chính mình | wʌnˈself
    onstage | trên sân khấu
    onto | lên trên | ˈɒntuː
    opening | sự mở đầu, lỗ hở | ˈəʊpənɪŋ
    operation | hoạt động, ca phẫu thuật | ˌɒpəˈreɪʃən
    opposition | sự đối lập | ˌɒpəˈzɪʃən
    oppress | áp bức | əˈpres
    oppression | sự áp bức | əˈpreʃən
    option | lựa chọn | ˈɒpʃən
    oral | bằng miệng | ˈɔːrəl
    orbit | quỹ đạo | ˈɔːbɪt
    orderly | ngăn nắp | ˈɔːdəli
    ordinary | bình thường | ˈɔːdɪnəri
    organ | cơ quan, đàn organ | ˈɔːɡən
    organic | hữu cơ | ɔːˈɡænɪk
    organisation | tổ chức | ˈɔːɡənaɪˌzeɪʃən
    organism | sinh vật | ˈɔːɡənɪzəm
    origin | nguồn gốc | ˈɒrɪdʒɪn
    otherwise | nếu không thì, khác đi | ˈʌðəˌwaɪz
    outdoor | ngoài trời | aʊtˈdɔː
    outdoors | ngoài trời | aʊtˈdɔːz
    outer | bên ngoài | ˈaʊtə
    outlaw | kẻ ngoài vòng pháp luật | ˈaʊtlɔː
    outline | phác thảo, đề cương | ˈaʊtlaɪn
    outstanding | xuất sắc, nổi bật | ˌaʊtˈstændɪŋ
    outward | hướng ra ngoài | ˈaʊtwəd
    outweigh | nặng hơn, vượt trội hơn | ˌaʊtˈweɪ
    overcome | vượt qua, chiến thắng | ˌəʊvəˈkʌm
    overjoyed | vui mừng khôn xiết | ˌəʊvəˈdʒɔɪd
    overnight | qua đêm | əʊvəˈnaɪt
    overwhelm | áp đảo, choáng ngợp | ˌəʊvəˈwelm
    overwhelming | áp đảo, choáng ngợp | ˌəʊvəˈwelmɪŋ
    overwork | sự làm việc quá sức | ˌəʊvəˈwɜːk
    owe | nợ | əʊ
    owing | do, nhờ vào | əʊɪŋ
    oxygen | oxy | ˈɒksɪdʒən
    pace | nhịp bước, tốc độ | ˈpætʃeɪ
    package | gói hàng, kiện hàng | ˈpækɪdʒ
    packing | sự đóng gói | ˈpækɪŋ
    paddle | mái chèo
    paid | được trả tiền | peɪd
    pain | cơn đau | peɪn
    painful | đau đớn | peɪnfl
    pale | nhợt nhạt, tái | peɪl
    palm | lòng bàn tay
    parachute | cái dù | ˈpærəʃuːt
    paradise | thiên đường | ˈpærədaɪs
    paralyse | làm tê liệt
    parcel | bưu kiện
    parental | thuộc cha mẹ | pəˈrentəl
    parking | việc đỗ xe | ˈpɑːkɪŋ
    partial | một phần | ˈpɑːʃəl
    participant | người tham gia | pɑːˈtɪsɪpənt
    participate | tham gia | pɑːˈtɪsɪpeɪt
    participle | phân từ | pɑːˈtɪsɪpəl
    particularly | đặc biệt là | pəˈtɪkjələli
    passion | niềm đam mê | ˈpæʃən
    passive | thụ động | ˈpæsɪv
    passport | hộ chiếu | ˈpɑːspɔːt
    password | mật khẩu
    patience | sự kiên nhẫn | ˈpeɪʃəns
    patrol | tuần tra | pəˈtrəʊl
    pattern | hoa văn, mẫu
    pause | tạm dừng | pɔːz
    peanut | đậu phộng, lạc | ˈpiːnʌt
    peculiar | kỳ lạ, đặc biệt | pɪˈkjuːliə
    penniless | không một xu dính túi | ˈpenɪləs
    penny | đồng xu | ˈpeni
    per | mỗi | pɜː
    percent | phần trăm | pəˈsent
    performer | người biểu diễn | pəˈfɔːmə
    permanent | vĩnh viễn, lâu dài | ˈpɜːmənənt
    permanently | vĩnh viễn | ˈpɜːmənəntli
    permit | cho phép | pəˈmɪt
    personally | cá nhân tôi, đích thân | ˈpɜːsənəli
    persuade | thuyết phục | pəˈsweɪd
    persuasive | có sức thuyết phục | pəˈsweɪsɪv
    phantom | bóng ma, ma | ˈfæntəm
    pharmacy | hiệu thuốc | ˈfɑːməsi
    philosopher | nhà triết học | fɪˈlɒsəfə
    philosophy | triết học | fɪˈlɒsəfi
    phoenix | phượng hoàng lửa | ˈfiːnɪks
    photocopy | bản photo | ˈfəʊtəˌkɒpi
    phrase | cụm từ | freɪz
    physics | vật lý | ˈfɪzɪks
    pie | bánh nướng | paɪ
    piety | lòng mộ đạo | ˈpaɪɪti
    pin | ghim, cái ghim
    pineapple | quả dứa, quả thơm
    pipe | ống dẫn | paɪp
    pit | hố | pɪt
    plain | đơn giản, trơn | pleɪn
    platform | sân ga, bục | ˈplætfɔːm
    pleasantly | một cách dễ chịu | ˈplezəntli
    plug | phích cắm | plʌɡ
    poet | nhà thơ | pəʊɪt
    poetry | thơ ca | ˈpəʊɪtri
    poison | chất độc | ˈpɔɪzən
    poisonous | có độc | ˈpɔɪzənəs
    pole | cột, cực | pəʊl
    policy | chính sách | ˈpɒləsi
    politely | lịch sự | pəˈlaɪtli
    politician | chính trị gia | ˌpɒlɪˈtɪʃən
    politics | chính trị | ˈpɒlɪtɪks
    pollutant | chất gây ô nhiễm | pəˈluːtənt
    pond | cái ao | pɒnd
    popcorn | bắp rang bơ | ˈpɒpkɔːn
    pork | thịt heo | pɔːk
    port | cảng | pɔːt
    positive | tích cực
    positively | một cách tích cực | ˈpɒzɪtɪvli
    possess | sở hữu | pəˈzes
    possession | tài sản, sự sở hữu | pəˈzeʃn
    possessive | sở hữu, hay chiếm hữu | pəˈzesɪv
    possibility | khả năng | ˌpɒsɪˈbɪlɪti
    postcard | bưu thiếp
    postman | người đưa thư | ˈpəʊsmən
    pot | cái nồi, cái bình | pɒt
    potential | tiềm năng | pəˈtenʃəl
    pottery | đồ gốm | ˈpɒtəri
    pound | đồng bảng Anh | paʊnd
    poverty | sự nghèo đói | ˈpɒvəti
    powder | bột | ˈpaʊdə
    practical | thực tế, thiết thực | ˈpræktɪkəl
    praise | lời khen | preɪz
    prayer | lời cầu nguyện | preə
    preference | sự ưa thích | prefrns
    prefix | tiền tố | ˈpriːfɪks
    pregnant | mang thai | ˈpreɡnənt
    prejudice | định kiến | ˈpredʒədɪs
    preparation | sự chuẩn bị | ˌprepəˈreɪʃn
    prepared | đã chuẩn bị, sẵn sàng | prɪˈpeəd
    preposition | giới từ | ˌprepəˈzɪʃən
    preschool | mẫu giáo
    prescription | đơn thuốc
    presence | sự có mặt | ˈprezəns
    presentation | bài thuyết trình | ˌprezənˈteɪʃən
    preservation | sự bảo tồn | ˌprezəˈveɪʃən
    preserve | bảo tồn, giữ gìn | prəˈzɜːv
    president | tổng thống, chủ tịch | ˈprezɪdənt
    press | báo chí, ấn | pres
    previous | trước đó | ˈpriːvɪəs
    priest | linh mục | priːst
    primarily | chủ yếu | ˈpraɪmərəli
    primitive | nguyên thủy, sơ khai | ˈprɪmɪtɪv
    principle | nguyên tắc | ˈprɪnsɪpəl
    prison | nhà tù | prɪzn
    prisoner | tù nhân | ˈprɪzənə
    privacy | sự riêng tư | ˈprɪvəsi
    prize | giải thưởng | praɪz
    probability | xác suất | ˌprɒbəˈbɪlɪti
    proceed | tiếp tục, tiến hành | prəˈsiːd
    process | quá trình | ˈprəʊses
    proclaim | tuyên bố | prəʊˈkleɪm
    procrastination | sự trì hoãn | prəʊˌkræstɪˈneɪʃən
    producer | nhà sản xuất | prəˈdjuːsə
    productive | năng suất | prəˈdʌktɪv
    profession | nghề nghiệp | prəˈfeʃən
    professor | giáo sư | prəˈfesə
    progress | tiến bộ, tiến triển | ˈprəʊɡres
    prohibition | sự cấm | ˌprəʊɪˈbɪʃən
    promote | thăng chức, quảng bá | prəˈməʊt
    promotion | sự thăng chức, khuyến mãi | prəˈməʊʃn
    pronoun | đại từ | ˈprəʊnaʊn
    proof | bằng chứng | pruːf
    properly | đúng cách | ˈprɒpəli
    proposal | đề xuất | prəˈpəʊzəl
    propose | đề xuất, cầu hôn | prəˈpəʊz
    prosperity | sự thịnh vượng | prɒˈsperɪti
    prosperous | thịnh vượng | ˈprɒsprəs
    protect | bảo vệ | prəˈtekt
    protection | sự bảo vệ | prəˈtekʃn
    protective | bảo vệ, che chắn | prəˈtektɪv
    protest | cuộc biểu tình, phản đối | ˈprəʊtest
    proud | tự hào | praʊd
    prove | chứng minh | pruːv
    proverb | tục ngữ | ˈprɒvɜːb
    provided | miễn là | prəˈvaɪdɪd
    psychological | thuộc tâm lý | ˌsaɪkəˈlɒdʒɪkl
    pub | quán rượu | pʌb
    publicly | công khai | ˈpʌblɪkli
    publisher | nhà xuất bản
    pullover | áo len chui đầu | ˈpʊləʊvə
    pump | cái bơm | pʌmp
    punish | trừng phạt | ˈpʌnɪʃ
    punishment | hình phạt | ˈpʌnɪʃmənt
    pupil | học sinh | ˈpjuːpəl
    puppy | chó con | ˈpʌpi
    pure | tinh khiết | pjʊə
    purify | làm sạch | ˈpjʊərɪfaɪ
    purse | ví nhỏ, ví tiền | pɜːs
    quake | rung chuyển, động đất | kweɪk
    qualified | đủ trình độ | ˈkwɒlɪfaɪd
    qualify | đủ điều kiện | ˈkwɒlɪfaɪ
    quantity | số lượng | ˈkwɒntɪti
    questionnaire | bảng câu hỏi | ˌkestʃəˈneə
    queue | hàng xếp | kjuː
    race | cuộc đua, chủng tộc | reɪs
    racial | thuộc chủng tộc | ˈreɪʃəl
    radiation | bức xạ | ˌreɪdiˈeɪʃən
    rage | cơn thịnh nộ | reɪdʒ
    rail | thanh ray, tay vịn
    railroad | đường sắt | ˈreɪlrəʊd
    railway | đường sắt | ˈreɪlˌweɪ
    rainfall | lượng mưa | ˈreɪnfɔːl
    rainforest | rừng mưa nhiệt đới | ˈreɪnfɒrɪst
    rank | cấp bậc, thứ hạng
    rapid | nhanh chóng | ˈræpɪd
    rapidly | nhanh chóng | ˈræpɪdli
    rare | hiếm | reə
    rarely | hiếm khi | ˈreːli
    raspberry | quả mâm xôi | ˈrɑːzbri
    ration | khẩu phần | ˈreɪʃən
    rational | hợp lý, có lý trí | ˈræʃnəl
    razor | dao cạo | ˈreɪzə
    react | phản ứng | riːˈækt
    realistic | thực tế | ˌrɪəˈlɪstɪk
    reality | thực tế | riːˈælɪti
    rearrange | sắp xếp lại | ˌriːəˈreɪndʒ
    reasonable | hợp lý | ˈriːzənəbəl
    rebuild | xây dựng lại | riːˈbɪld
    recall | nhớ lại, triệu hồi | rɪˈkɔːl
    reception | lễ tân, sự tiếp đón | rɪˈsepʃn
    recite | đọc thuộc lòng | rɪˈsaɪt
    reclaim | đòi lại, cải tạo | rɪˈkleɪm
    recognise | nhận ra | ˈrekənaɪz
    recording | bản ghi âm | rɪˈkɔːdɪŋ
    recover | hồi phục | rɪˈkʌvə
    recovery | sự hồi phục | rɪˈkʌvəri
    recycled | được tái chế
    recycling | việc tái chế
    reduce | giảm | rɪˈdʒuːs
    reduction | sự giảm bớt | rɪˈdʌkʃən
    reef | rạn san hô | riːf
    referee | trọng tài | ˌrefəˈriː
    reflection | sự phản chiếu, hình phản chiếu | rɪˈflekʃən
    refreshments | đồ ăn nhẹ, đồ uống
    refund | tiền hoàn lại | rɪˈfʌnd
    refusal | sự từ chối | rɪˈfjuːzl
    refuse | từ chối | rɪˈfjuːz
    regain | lấy lại | riːˈɡeɪn
    regard | coi như, xem là | rɪˈɡɑːd
    regarding | về việc, liên quan đến | rɪˈɡɑːdɪŋ
    region | vùng, khu vực | ˈriːdʒən
    regional | thuộc vùng | ˈriːdʒənəl
    register | đăng ký | ˈredʒɪstə
    registration | sự đăng ký | ˌredʒɪˈstreɪʃən
    regulation | quy định | ˌreɡjʊˈleɪʃən
    reject | bác bỏ, từ chối | rɪˈdʒekt
    relate | liên quan, kể lại | rɪˈleɪt
    relation | mối quan hệ | rɪˈleɪʃn
    relationship | mối quan hệ | rɪˈleɪʃnˌʃɪp
    relative | họ hàng, tương đối
    relatively | tương đối
    relaxing | thư giãn
    reliable | đáng tin cậy | rɪˈlaɪəbl
    religion | tôn giáo | rɪˈlɪdʒən
    religious | thuộc tôn giáo
    rely | dựa vào, tin cậy | rɪˈlaɪ
    remainder | phần còn lại | rɪˈmeɪndə
    remark | nhận xét | rɪˈmɑːk
    remarkable | đáng chú ý | rɪˈmɑːkəbl
    remedy | cách chữa, phương thuốc | ˈremədi
    remembrance | sự tưởng nhớ | rɪˈmembrəns
    remove | loại bỏ, gỡ bỏ | rɪˈmuːv
    renew | làm mới, gia hạn | rɪˈnjuː
    repay | hoàn trả | riˈpeɪ
    repeatedly | lặp đi lặp lại | rɪˈpiːtɪdli
    representative | người đại diện | ˌreprɪˈzentɪv
    reproduce | sao chép, sinh sản | ˌriːprəˈdjuːs
    republic | nước cộng hòa
    reputation | danh tiếng | ˌrepjʊˈteɪʃən
    require | yêu cầu, đòi hỏi | rɪˈkwaɪə
    requirement | yêu cầu | rɪˈkwʌɪəmnt
    rescue | giải cứu | ˈreskjuː
    researcher | nhà nghiên cứu | rɪˈsɜːtʃə
    resemble | giống | rɪˈzembəl
    reservation | sự đặt chỗ
    reserve | dự trữ | rɪˈzɜːv
    resident | cư dân | ˈrezɪdənt
    residential | thuộc khu dân cư | ˌrezɪˈdenʃəl
    resist | chống lại | rɪˈzɪst
    resolve | giải quyết | rɪˈzɒlv
    resort | khu nghỉ dưỡng | rɪˈzɔːt
    respect | sự tôn trọng | rɪˈspekt
    respectable | đáng kính
    respond | phản hồi | rɪˈspɒnd
    responsibility | trách nhiệm | rɪˌspɒnsəˈbɪlɪti
    responsible | chịu trách nhiệm | rɪˈspɒnsəbəl
    rest | nghỉ ngơi, phần còn lại | rest
    restore | khôi phục | rɪˈstɔː
    restrict | hạn chế | rɪˈstrɪkt
    retail | bán lẻ
    retain | giữ lại | rɪˈteɪn
    retell | kể lại | riˈtel
    retrospect | sự nhìn lại quá khứ | ˈretrəˌspekt
    reunification | sự thống nhất lại
    reunify | thống nhất lại
    revise | ôn tập, sửa đổi | rɪˈvaɪz
    revision | sự ôn tập, sự sửa đổi | rɪˈvɪʒən
    reward | phần thưởng | rɪˈwɔːd
    rewrite | viết lại | ˈriːraɪt
    rid | loại bỏ, thoát khỏi | rɪd
    riddle | câu đố | ˈrɪdəl
    ridiculous | lố bịch, buồn cười | rɪˈdɪkjʊləs
    ripe | chín | raɪp
    rise | sự tăng, tăng lên | raɪz
    risk | rủi ro | rɪsk
    roadside | lề đường | ˈrəʊdsaɪd
    robot | người máy | ˈrəʊbɒt
    rolling | lăn, lượn sóng | ˈrəʊlɪŋ
    rotten | thối rữa, mục nát | rɒtn
    rough | gồ ghề, thô | rʌf
    routine | thói quen hằng ngày | ruːˈtiːn
    rubber | cao su | ˈrʌbə
    rubbish | rác | ˈrʌbɪʃ
    rudely | thô lỗ | ˈruːdli
    runaway | kẻ bỏ trốn, mất kiểm soát | ˈrʌnəweɪ
    runway | đường băng | ˈrʌnweɪ
    sacred | thiêng liêng | ˈseɪkrɪd
    sadness | nỗi buồn | ˈsædnəs
    safari | chuyến săn thú | səˈfɑːri
    safeguard | biện pháp bảo vệ | ˈseɪfɡɑːd
    safely | an toàn | ˈseɪfli
    safety | sự an toàn | ˈseɪfti
    salesman | nhân viên bán hàng
    salmon | cá hồi | ˈsæmən
    sand | cát | sænd
    sandal | dép quai | ˈsændəl
    satisfaction | sự hài lòng | sætɪsˈfækʃən
    satisfied | hài lòng | ˈsætɪsfaɪd
    saucepan | cái xoong | ˈsɔːspən
    saucer | cái đĩa lót tách | ˈsɔːsə
    scan | quét | skæn
    scare | làm sợ hãi | skeə
    scared | sợ hãi | skeəd
    scary | đáng sợ | ˈskeəri
    scatter | rải rác, tán loạn | ˈskætə
    scenic | đẹp như tranh | ˈsiːnɪk
    scholar | học giả | ˈskɒlə
    scholarship | học bổng | ˈskɒləʃɪp
    schoolmate | bạn cùng trường | ˈskuːlˌmeɪt
    schoolteacher | giáo viên
    scold | mắng | skəʊld
    scope | phạm vi | skəʊp
    score | điểm số | skɔː
    scratch | vết xước, gãi | skrætʃ
    sculpture | tác phẩm điêu khắc | ˈskʌlptjə
    seawater | nước biển
    seaweed | rong biển | ˈsiːwiːd
    secretly | bí mật | ˈsiːkrɪtli
    secure | an toàn, chắc chắn | sɪˈkjʊə
    security | an ninh | sɪˈkjʊərɪti
    seize | nắm lấy, chiếm lấy | siːz
    select | chọn lựa | sɪˈlekt
    selection | sự lựa chọn | səˈlekʃən
    selfish | ích kỷ | ˈselfɪʃ
    sensation | cảm giác | senˈseɪʃən
    separation | sự chia cắt, sự chia ly | ˌsepəˈreɪʃən
    sequence | chuỗi, trình tự | ˈsiːkwəns
    series | loạt, chuỗi | ˈsɪəriːz
    serious | nghiêm túc, nghiêm trọng | ˈsɪəriəs
    server | máy chủ, người phục vụ | ˈsɜːvə
    service | dịch vụ | ˈsɜːvɪs
    session | buổi, phiên | ˈseʃən
    setting | bối cảnh, cài đặt | ˈsetɪŋ
    settle | định cư, giải quyết | ˈsetəl
    settlement | khu định cư, sự dàn xếp | ˈsetəlmənt
    settler | người định cư | ˈsetlə
    severe | nghiêm trọng, khắc nghiệt | sɪˈvɪə
    severely | nghiêm trọng
    shadowy | mờ tối, có bóng | ˈʃædəʊi
    shallow | nông | ˈʃæləʊ
    shame | sự xấu hổ
    shameful | đáng xấu hổ | ˈʃeɪmfəl
    sharp | sắc, nhọn | ʃɑːp
    shave | cạo râu | ʃeɪv
    sheer | tuyệt đối, dốc đứng | ʃɪə
    sheet | tấm, tờ, ga giường | ʃiːt
    shelter | nơi trú ẩn | ˈʃeltə
    sheriff | cảnh sát trưởng | ˈʃerɪf
    shift | dịch chuyển, ca làm | ʃɪft
    shiny | sáng bóng | ˈʃaɪni
    shiver | rùng mình, run | ˈʃɪvə
    shocked | sốc, bàng hoàng | ʃɒkt
    shocking | gây sốc | ˈʃɒkɪŋ
    shopper | người mua sắm | ˈʃɒpə
    shortage | sự thiếu hụt | ˈʃɔːtɪdʒ
    shortly | chẳng bao lâu nữa
    shrimp | con tôm | ʃrɪmp
    sickness | bệnh tật | ˈsɪknɪs
    sidewalk | vỉa hè | ˈsaɪdwɔːk
    sigh | tiếng thở dài | saɪ
    signature | chữ ký | ˈsɪɡnətʃə
    significance | tầm quan trọng, ý nghĩa | sɪɡˈnɪfɪkəns
    signpost | biển chỉ đường
    silent | im lặng | ˈsaɪlənt
    silk | tơ lụa | sɪlk
    similarity | sự giống nhau | ˌsɪmɪˈlærɪti
    similarly | tương tự | ˈsɪmələli
    simplify | đơn giản hóa | ˈsɪmplɪfaɪ
    simultaneously | đồng thời | ˌsɪmlˈteɪnɪəsli
    skeleton | bộ xương | ˈskelɪtən
    skin | da | skɪn
    skyscraper | tòa nhà chọc trời | ˈskaɪˌskreɪpə
    slavery | chế độ nô lệ | ˈsleɪvəri
    sleeve | tay áo | sliːv
    slight | nhẹ, chút ít
    slightly | một chút | ˈslaɪtli
    slip | trượt chân | slɪp
    slogan | khẩu hiệu | sləʊɡn
    slope | dốc, sườn dốc | sləʊp
    slot | khe, rãnh | slɒt
    smoker | người hút thuốc
    sneeze | hắt hơi | sniːz
    snowboard | ván trượt tuyết | ˈsnəʊˌbɔːd
    snowstorm | bão tuyết | ˈsnəʊstɔːm
    socially | về mặt xã hội
    soil | đất | sɔɪl
    solid | rắn, chắc chắn | ˈsɒlɪd
    somehow | bằng cách nào đó
    someplace | một nơi nào đó | ˈsʌmˌpleɪs
    sometime | vào lúc nào đó | ˈsʌmˌtaɪm
    sometimes | đôi khi | ˈsʌmtaɪmz
    soothe | xoa dịu | suːð
    sophomore | sinh viên năm hai | ˈsɒfəmɔː
    sore | đau nhức | sɔː
    sorrow | nỗi đau buồn | ˈsɒrəʊ
    sort | loại, sắp xếp | sɔːt
    soul | linh hồn | səʊl
    sour | chua | saʊə
    southeast | đông nam
    southern | phía nam | ˈsʌðən
    southwest | tây nam
    souvenir | quà lưu niệm | ˌsuːvəˈnɪə
    sparkle | lấp lánh | ˈspɑːkəl
    specialise | chuyên về
    specialist | chuyên gia | ˈspeʃəlɪst
    specially | đặc biệt | ˈspeʃəli
    spectacular | ngoạn mục | spekˈtækjʊlə
    spectator | khán giả | spekˈteɪtə
    spelling | cách đánh vần | ˈspelɪŋ
    sphere | hình cầu | sfɪə
    spice | gia vị | spaɪs
    spicy | cay | ˈspaɪsi
    spinach | rau bina, rau chân vịt | ˈspɪnɪtʃ
    spiral | xoắn ốc | ˈspaɪrəl
    spirit | tinh thần, linh hồn | ˈspɪrɪt
    spiritual | thuộc tinh thần | ˈspɪrɪtʃʊəl
    spoil | làm hỏng | spɔɪl
    sponge | miếng bọt biển | spʌndʒ
    sponsor | nhà tài trợ | ˈspɒnsəː
    sports | thể thao | spɔːrts
    sportsmanship | tinh thần thể thao
    stable | ổn định, vững chắc | ˈsteɪbəl
    stall | quầy hàng | stɔːl
    standard | tiêu chuẩn | ˈstændəd
    stare | nhìn chằm chằm | steə
    status | địa vị, tình trạng | ˈsteɪtəs
    steadily | đều đặn, vững vàng | ˈstedɪli
    steady | vững vàng, đều đặn
    steam | hơi nước | stiːm
    steel | thép | stiːl
    steep | dốc | stiːp
    stem | thân cây | stem
    stick | cây gậy, dán | stɪk
    sticker | hình dán
    sticky | dính | ˈstɪki
    stir | khuấy | stɜː
    storage | kho chứa, lưu trữ | ˈstɔːrɪdʒ
    stormy | có bão
    storyteller | người kể chuyện
    strain | sự căng thẳng | streɪn
    strangely | một cách kỳ lạ | ˈstreɪndʒli
    strategic | mang tính chiến lược
    straw | ống hút, rơm | strɔː
    strawberry | dâu tây | ˈstrɔːbri
    stream | dòng suối
    strengthen | tăng cường | ˈstreŋθən
    stress | căng thẳng | stres
    stressed | căng thẳng | strest
    stressful | gây căng thẳng | ˈstresfəl
    stretch | kéo giãn, duỗi ra | stretʃ
    stricken | bị ảnh hưởng nặng | ˈstrɪkən
    strip | dải, dải băng | strɪp
    stripe | sọc | straɪp
    struggle | đấu tranh, vật lộn | ˈstrʌɡəl
    stubborn | bướng bỉnh | ˈstʌbən
    stuck | bị kẹt
    studio | phòng thu, xưởng | ˈstjuːdiəʊ
    stuffed | nhồi, đầy ắp | stʌft
    stumble | vấp ngã
    stun | làm choáng váng
    stunning | tuyệt đẹp
    stupid | ngu ngốc | ˈstjuːpɪd
    stylish | phong cách, thời trang | ˈstaɪlɪʃ
    subconscious | tiềm thức | sʌbˈkɒnʃəs
    submarine | tàu ngầm | sʌbməˈriːn
    substitute | người thay thế, thay thế
    suddenly | đột nhiên | ˈsʌdənli
    suffer | chịu đựng, đau khổ | ˈsʌfə
    suffix | hậu tố | ˈsʌfɪks
    summarise | tóm tắt
    summit | đỉnh núi | ˈsʌmɪt
    sunbathe | tắm nắng | ˈsʌnbeɪð
    sundial | đồng hồ mặt trời | ˈsʌnˌdaɪəl
    sunrise | bình minh
    sunset | hoàng hôn | ˈsʌnˌset
    superior | cấp trên, vượt trội | suːˈpɪəriə
    superstition | sự mê tín | ˌsuːpəˈstɪʃən
    supply | sự cung cấp, nguồn cung | səˈplaɪ
    supporter | người ủng hộ | səˈpɔːtə
    supportive | hay ủng hộ | səˈpɔːtɪv
    suppose | cho rằng, giả sử | səˈpəʊz
    supposedly | theo như người ta cho là | səˈpəʊzɪdli
    surely | chắc chắn | ˈʃɔːli
    surface | bề mặt | ˈsɜːfɪs
    surgeon | bác sĩ phẫu thuật | ˈsɜːdʒən
    surgery | phẫu thuật | ˈsɜːdʒəri
    surprisingly | đáng ngạc nhiên là | səˈpraɪzɪŋli
    surround | bao quanh | səˈraʊnd
    surrounding | xung quanh | səˈraʊndɪŋ
    survival | sự sống sót | səˈvaɪvəl
    survivor | người sống sót | səˈvaɪvə
    suspect | nghi phạm | səˈspekt
    suspicion | sự nghi ngờ | səˈspɪʃən
    swarm | bầy, đàn | swɔːm
    swear | thề, chửi thề | sweə
    sweatshirt | áo nỉ | ˈswetʃəːt
    swell | sưng lên, phồng lên | swel
    swimmer | người bơi | ˈswɪmə
    switch | công tắc, chuyển đổi | swɪtʃ
    swollen | sưng phồng | ˈswəʊlən
    sword | thanh kiếm | sɔːd
    sympathy | sự cảm thông
    symptom | triệu chứng | ˈsɪmtəm
    syndrome | hội chứng | ˈsɪndrəʊm
    systematic | có hệ thống | ˌsɪstɪˈmætɪk
    tablet | máy tính bảng, viên thuốc | ˈtæblət
    takeaway | đồ ăn mang đi | ˈteɪkəweɪ
    takeoff | cất cánh
    tale | câu chuyện | teɪl
    talented | có tài | ˈtæləntɪd
    talkative | hay nói | ˈtɔːkətɪv
    tank | bể chứa, xe tăng | tæŋk
    taste | vị, nếm | teɪst
    tasteless | vô vị, nhạt nhẽo | ˈteɪstləs
    tasty | ngon | ˈteɪsti
    tax | thuế | tæks
    teaching | việc giảng dạy | ˈtiːtʃɪŋ
    teammate | đồng đội | ˈtiːmˌmeɪt
    teamwork | tinh thần đồng đội
    tease | trêu chọc | tiːz
    technique | kỹ thuật | tekˈniːk
    technological | thuộc công nghệ | ˌteknəˈlɒdʒɪkəl
    teen | thiếu niên | tiːn
    telecommunications | viễn thông
    telegram | bức điện tín | ˈteləˌɡræm
    teller | nhân viên giao dịch | ˈtelə
    temper | tính khí | ˈtempə
    temporary | tạm thời | ˈtempərəri
    tempt | cám dỗ | temt
    tend | có xu hướng
    tendency | xu hướng | ˈtendənsi
    tense | căng thẳng | tens
    tension | sự căng thẳng | tenʃn
    tent | cái lều
    term | thuật ngữ, học kỳ | tɜːm
    terminal | nhà ga, thiết bị đầu cuối | ˈtɜːmɪnəl
    terribly | cực kỳ, tồi tệ | ˈterɪbli
    terrific | tuyệt vời | təˈrɪfɪk
    terrified | khiếp sợ | ˈterɪfaɪd
    terror | nỗi kinh hoàng | ˈterə
    thankful | biết ơn
    theft | vụ trộm | θeft
    theory | lý thuyết | ˈθɪəri
    thirst | cơn khát | θɜːst
    thorough | kỹ lưỡng | ˈθʌrə
    threat | mối đe dọa | θret
    threatening | đe dọa | ˈθretənɪŋ
    thriller | phim kinh dị gay cấn | ˈθrɪlə
    throughout | suốt, khắp
    thumb | ngón tay cái | θʌm
    thump | đập thình thịch | θʌmp
    thunderous | vang như sấm | ˈθʌndərəs
    thus | do đó
    tick | tiếng tích tắc, dấu tích | tɪk
    tide | thủy triều | taɪd
    tighten | siết chặt | ˈtaɪtən
    tightly | chặt | ˈtaɪtli
    tile | gạch ngói | taɪl
    timely | kịp thời | ˈtaɪmli
    tin | thiếc, hộp thiếc | tɪn
    tiny | nhỏ xíu | ˈtaɪni
    tire | làm mệt | taɪə
    tiring | mệt mỏi | ˈtaɪərɪŋ
    tissue | khăn giấy, mô | ˈtɪsjuː
    tobacco | thuốc lá | təˈbækəʊ
    tongue | cái lưỡi | tʌŋ
    toothpaste | kem đánh răng | ˈtuːθpeɪst
    toss | tung, ném | tɒs
    total | tổng cộng | təʊtl
    totally | hoàn toàn | ˈtəʊtəli
    tourism | du lịch | ˈtʊərɪzəm
    tournament | giải đấu | ˈtʊənəmənt
    trace | dấu vết
    tracksuit | bộ đồ thể thao
    traditionally | theo truyền thống | trəˈdɪʃənəli
    tragedy | bi kịch | ˈtrædʒɪdi
    tragic | bi thảm | ˈtrædʒɪk
    trail | đường mòn, vệt | treɪl
    transfer | chuyển giao, chuyển khoản | trɑːnsˈfɜː
    transformation | sự biến đổi | ˌtrænsfəˈmeɪʃən
    transitional | mang tính chuyển tiếp
    translate | dịch | trɑːnzˈleɪt
    transport | giao thông, vận chuyển | trænsˈpɔːt
    transportation | giao thông vận tải | trænspɔːˈteɪʃən
    trash | rác | træʃ
    treat | đối xử, chiêu đãi | triːt
    treatment | sự điều trị | ˈtriːtmənt
    tremble | run rẩy | trembl
    trend | xu hướng | trend
    trigger | cò súng, kích hoạt | ˈtrɪɡə
    trim | tỉa, cắt gọn | trɪm
    triumph | chiến thắng | traɪʌmf
    tropical | nhiệt đới | ˈtrɒpɪkəl
    trumpet | kèn trumpet | ˈtrʌmpɪt
    trustworthy | đáng tin cậy | ˈtrʌstwɜːði
    tumble | ngã nhào
    tuna | cá ngừ | ˈtjuːnə
    turbulence | sự nhiễu động | ˈtɜːbjələns
    turning | khúc rẽ | ˈtɜːnɪŋ
    twin | sinh đôi | twɪn
    twist | xoắn, vặn | twɪst
    typical | điển hình | ˈtɪpɪkəl
    typically | thường thì, điển hình | ˈtɪpɪkli
    unable | không thể | ʌnˈeɪbl
    unafraid | không sợ hãi | ʌnəˈfreɪd
    unbelievable | không thể tin nổi | ˌʌnbɪˈliːvəbl
    uncertainty | sự không chắc chắn | ʌnˈsɜːtənti
    unclear | không rõ ràng | ʌnˈklɪə
    uncontrollable | không thể kiểm soát
    uncover | khám phá, mở ra | ʌnˈkʌvə
    underage | chưa đủ tuổi | ˌʌndərˈeɪdʒ
    undergo | trải qua | ˌʌndəˈɡəʊ
    underneath | bên dưới | ˌʌndəˈniːθ
    underpants | quần lót | ˈʌndəˌpænts
    undo | hoàn tác, cởi ra | ʌnˈduː
    undress | cởi quần áo | ʌnˈdres
    unemployed | thất nghiệp | ˌʌnɪmˈplɔɪd
    unemployment | nạn thất nghiệp | ʌnɪmˈplɔɪmənt
    unexpected | bất ngờ
    unexpectedly | bất ngờ
    unfairly | một cách bất công
    unfit | không phù hợp, kém thể lực | ʌnˈfɪt
    unfold | mở ra, trải ra | ʌnˈfəʊld
    unfortunate | không may | ʌnˈfɔːtʃənɪt
    unfriendly | không thân thiện | ʌnˈfrenli
    unheard | không ai nghe thấy | ʌnˈhɜːd
    unify | thống nhất | ˈjuːnɪfaɪ
    uninterested | không quan tâm
    uninteresting | nhàm chán
    union | liên minh, công đoàn | ˈjuːnjən
    unique | độc nhất | juːˈniːk
    unite | hợp nhất
    unless | trừ khi
    unlikely | không chắc | ʌnˈlaɪkli
    unlucky | xui xẻo | ʌnˈlʌki
    unpack | dỡ đồ ra | ʌnˈpæk
    unpredictable | khó đoán
    unrelated | không liên quan
    untidy | lộn xộn | ʌnˈtaɪdi
    unusually | khác thường | ʌnˈjuːʒuəli
    unwanted | không mong muốn | ʌnˈwɒntɪd
    unwell | không khỏe | ʌnˈwel
    update | cập nhật | ˈʌpdeɪt
    uplifted | phấn chấn
    upload | tải lên | ˌʌpˈləʊd
    upper | phía trên | ˈʌpə
    upward | hướng lên | ˈʌpwəd
    urge | sự thôi thúc | ɜːdʒ
    urgent | khẩn cấp
    usage | cách dùng | ˈjuːsɪdʒ
    useless | vô dụng | ˈjuːsləs
    vacancy | chỗ trống | ˈveɪkənsi
    vague | mơ hồ | veɪɡ
    vain | vô ích, kiêu ngạo | veɪn
    valuable | quý giá | ˈvæljubl
    variety | sự đa dạng | vəˈraɪɪti
    various | nhiều loại khác nhau | ˈveəriəs
    vary | thay đổi | ˈveəri
    vast | rộng lớn | vɑːst
    vegetarian | người ăn chay | vedʒɪˈteəriən
    vehicle | phương tiện | ˈviːɪkəl
    vein | tĩnh mạch | veɪn
    vessel | tàu thuyền, bình | ˈvesəl
    vet | bác sĩ thú y | vet
    via | thông qua | vaɪə
    vice | thói xấu, phó | vaɪs
    victim | nạn nhân | ˈvɪktɪm
    victory | chiến thắng | ˈvɪktəri
    viewpoint | quan điểm
    violence | bạo lực
    violently | dữ dội | ˈvaɪləntli
    virtual | ảo | ˈvɜːtʃʊəl
    virus | vi-rút | ˈvaɪrəs
    visa | thị thực | ˈviːzə
    visible | nhìn thấy được | ˈvɪzɪbl
    vision | thị lực, tầm nhìn | ˈvɪʒən
    visual | thuộc thị giác | ˈvɪʒuːəl
    visually | về mặt hình ảnh | ˈvɪzjuəli
    vivid | sống động | ˈvɪvɪd
    vividly | một cách sống động | ˈvɪvɪdli
    volume | âm lượng, khối lượng | ˈvɒljuːm
    volunteer | tình nguyện | ˌvɒlnˈtɪə
    vowel | nguyên âm
    voyage | chuyến đi biển
    wagon | xe ngựa, toa xe | ˈwæɡən
    ward | phòng bệnh, khu | wɔːd
    wardrobe | tủ quần áo | ˈwɔːdrəʊb
    warmly | ấm áp | ˈwɔːmli
    warmth | hơi ấm | wɔːmθ
    warn | cảnh báo | wɔːn
    warning | lời cảnh báo | ˈwɔːnɪŋ
    warranty | bảo hành | ˈwɒrənti
    warrior | chiến binh | ˈwɒriə
    washbowl | bồn rửa mặt
    waste | rác thải, lãng phí | weɪst
    wasteful | lãng phí | ˈweɪstfəl
    waterfall | thác nước | ˈwɔːtəfɔːl
    wax | sáp | wæks
    weakness | điểm yếu | ˈwiːknɪs
    weapon | vũ khí | ˈwepən
    webcam | camera web
    weird | kỳ quặc | wɪəd
    westward | về phía tây | ˈwestwəd
    wetland | vùng đất ngập nước
    whale | cá voi | weɪl
    whenever | bất cứ khi nào | wəˈnevə
    wherever | bất cứ nơi đâu | weəˈrevə
    whether | liệu có hay không | ˈweðə
    whichever | bất cứ cái nào
    whisper | thì thầm | ˈwɪspə
    whoever | bất cứ ai | huˈevə
    widespread | phổ biến, lan rộng | ˌwaɪdˈspred
    wildlife | động vật hoang dã | ˈwaɪldlaɪf
    wildly | một cách hoang dại | ˈwaɪldli
    willingness | sự sẵn lòng | ˈwɪlɪŋnəs
    windscreen | kính chắn gió | ˈwɪnskriːn
    windsurfing | lướt ván buồm
    wing | cánh | wɪŋ
    wire | dây điện, dây thép | waɪə
    wither | héo úa | ˈwɪðə
    witness | nhân chứng | ˈwɪtnɪs
    wizard | phù thủy | ˈwɪzəd
    working | đang làm việc, đang chạy | ˈwɜːkɪŋ
    workout | buổi tập luyện | ˈwɜːkaʊt
    workplace | nơi làm việc
    workshop | xưởng, hội thảo | ˈwɜːkʃɒp
    worn | cũ, sờn | wɔːn
    worth | đáng giá | wɜːθ
    worthwhile | đáng bỏ công
    worthy | xứng đáng | ˈwɜːði
    wound | vết thương | wuːnd
    wrap | gói, bọc | ræp
    wrapping | giấy gói | ˈræpɪŋ
    wrist | cổ tay | rɪst
    wristwatch | đồng hồ đeo tay | ˈrɪstˌwɒtʃ
    written | bằng văn bản
    yell | hét lên | jel
    yoga | yoga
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
    abandoned | bị bỏ hoang | əˈbændənd
    abnormally | bất thường
    abolish | bãi bỏ | əˈbɒlɪʃ
    aboriginal | thuộc thổ dân | ˌæbəˈrɪdʒɪnəl
    abruptly | đột ngột
    absentee | người vắng mặt
    absurd | vô lý | əbˈsɜːd
    abuse | lạm dụng, ngược đãi | əˈbjuːs
    accessibility | khả năng tiếp cận | əkˌsesəˈbɪlɪti
    accommodation | chỗ ở | əˌkɒməˈdeɪʃən
    accordingly | do đó, tương ứng | əˈkɔːdɪŋli
    accumulate | tích lũy | əˈkjuːmjʊˌleɪt
    accusation | lời buộc tội | ˌækjʊˈzeɪʃn
    achievable | có thể đạt được | əˈtʃiːvəbəl
    acid | axit | ˈæsɪd
    acquisition | sự giành được, sự mua lại | ˌækwɪˈzɪʃən
    actively | tích cực | ˈæktɪvli
    actual | thực tế
    acute | cấp tính, sắc bén | əˈkjuːt
    adaptable | dễ thích nghi
    addict | người nghiện | ˈædɪkt
    addicted | nghiện | əˈdɪktɪd
    addiction | chứng nghiện | əˈdɪkˌʃən
    additionally | thêm vào đó
    adequate | đủ, thỏa đáng | ˈædɪkwət
    adequately | một cách thỏa đáng
    adjustment | sự điều chỉnh | əˈdʒʌstmənt
    administrative | thuộc hành chính | ədˈmɪnɪstrətɪv
    admirable | đáng ngưỡng mộ
    admiringly | với vẻ ngưỡng mộ | ədˈmaɪrɪŋli
    admittedly | phải thừa nhận là
    adopted | được nhận nuôi, được áp dụng | əˈdɒptɪd
    adoption | sự nhận nuôi, sự áp dụng | əˈdɒpʃən
    adore | yêu quý, rất thích | əˈdɔː
    adorn | trang trí | əˈdɔːn
    advancement | sự tiến bộ | ædˈvɑːnsmənt
    advent | sự xuất hiện, sự ra đời | ˈædvent
    adventurous | thích phiêu lưu
    adverse | bất lợi | ˈædvəs
    adversely | một cách bất lợi
    adversity | nghịch cảnh | ædˈvɜːsɪti
    affectionate | trìu mến | əˈfekʃənət
    affectionately | một cách trìu mến | əˈfekʃənətli
    affordable | giá phải chăng | əˈfɔːdəbəl
    ageless | không tuổi, trẻ mãi
    aggressively | một cách hung hăng
    agonise | trăn trở, day dứt
    agony | nỗi đau đớn | ˈæɡəni
    aircraft | máy bay | ˈeəkrɑːft
    aircrew | phi hành đoàn
    alcoholism | chứng nghiện rượu | ˈælkəhɒˌlɪzəm
    alert | tỉnh táo, cảnh giác | əˈlɜːt
    allegation | lời cáo buộc | ˌælɪˈɡeɪʃən
    alliance | liên minh | əˈlaɪəns
    ally | đồng minh | ˈælaɪ
    alongside | bên cạnh, dọc theo | əˌlɒŋˈsaɪd
    alphabetical | theo bảng chữ cái | ˌælfəˈbetɪkəl
    altar | bàn thờ | ˈɒltə
    alter | thay đổi, sửa đổi | ˈɒltə
    alternate | xen kẽ, luân phiên | ɒlˈtɜːnət
    alternatively | hoặc là, cách khác | ɒlˈtɜːnətɪvli
    altitude | độ cao | ˈæltɪˌtjuːd
    aluminium | nhôm | ˌælʊˈmɪniəm
    amaze | làm kinh ngạc | əˈmeɪz
    amazement | sự kinh ngạc | əˈmeɪzmənt
    amazingly | một cách đáng kinh ngạc | əˈmeɪzɪŋli
    ambassador | đại sứ | æmˈbæsədə
    ambiguity | sự mơ hồ | æmbɪˈɡjuːɪti
    ammonia | amoniac | əˈməʊnɪə
    amongst | giữa, trong số | əˈmʌŋst
    ample | dồi dào, rộng rãi | ˈæmpəl
    amplifier | bộ khuếch đại | ˈæmpləfaɪə
    amplify | khuếch đại | ˈæmpləfaɪ
    amuse | làm vui, giải trí | əˈmjuːz
    analyst | nhà phân tích | ˈænəlɪst
    anchor | cái neo | ˈæŋkəː
    anchorage | bến neo đậu | ˈæŋkərɪdʒ
    anchorman | người dẫn chương trình
    anchorperson | người dẫn chương trình
    anguish | nỗi thống khổ | ˈæŋɡwɪʃ
    animate | làm sống động | ˈænɪmət
    anonymous | vô danh, nặc danh | əˈnɒnɪməs
    antiaircraft | phòng không
    antibacterial | kháng khuẩn
    anticancer | chống ung thư
    anticipation | sự mong đợi | ænˌtɪsɪˈpeɪʃən
    antipollution | chống ô nhiễm | æntaɪpəˈluːʃən
    antistatic | chống tĩnh điện
    antivirus | chống vi-rút | ˈæntɪvʌɪrəs
    apostrophe | dấu nháy đơn | əˈpɒstrəfi
    applicant | người nộp đơn | ˈæplɪkənt
    appreciative | biết ơn, trân trọng | əˈpriʃətɪv
    appropriately | một cách thích hợp
    approximate | xấp xỉ | əˈprɒksɪmət
    arch | vòm cuốn | ɑːtʃ
    archeologist | nhà khảo cổ
    arctic | (thuộc) Bắc Cực
    arena | đấu trường | əˈriːnə
    aristocracy | tầng lớp quý tộc | ˌærɪˈstɒkrəsi
    armful | một ôm đầy | ɑːmfl
    arouse | khơi dậy, đánh thức | əˈraʊz
    arrogant | kiêu ngạo | ˈærəɡənt
    artery | động mạch | ˈɑːtəri
    artificially | một cách nhân tạo
    artistry | tài nghệ | ˈɑːtɪstri
    ash | tro | æʃ
    aspiration | khát vọng | ˌæspəˈreɪʃən
    aspire | khao khát, ước mong | əˈspaɪə
    assault | cuộc tấn công | əˈsɒlt
    assemble | tập hợp, lắp ráp | əˈsembəl
    assembly | cuộc họp, hội đồng | əˈsemblɪ
    assert | khẳng định | əˈsɜːt
    assess | đánh giá | əˈses
    assessment | sự đánh giá | əˈsesmənt
    assumption | giả định | əˈsʌmʃn
    assurance | sự đảm bảo | əˈʃɔːrəns
    assure | cam đoan, bảo đảm | əˈʃɔː
    astonish | làm ngạc nhiên | əˈstɒnɪʃ
    astonished | ngạc nhiên | əˈstɒnɪʃt
    astonishing | đáng kinh ngạc | əˈstɒnɪʃɪŋ
    astonishment | sự ngạc nhiên | əˈstɒnɪʃmənt
    athletics | điền kinh | æθˈletɪks
    attached | gắn bó | əˈtætʃt
    attainable | có thể đạt được | əˈteɪnəbəl
    attainment | sự đạt được | əˈteɪnmənt
    attendance | sự có mặt | əˈtendəns
    attentive | chăm chú, chu đáo | əˈtentɪv
    attentively | một cách chăm chú
    attractiveness | sức hấp dẫn
    attribute | thuộc tính | ˈætrɪbjuːt
    atypical | không điển hình | eɪˈtɪpɪkəl
    aubergine | cà tím | ˈəʊbəʒiːn
    audit | kiểm toán | ˈɔːdɪt
    audition | buổi thử giọng | ɔːˈdɪʃn
    authorise | cho phép, ủy quyền
    authoritative | có thẩm quyền | ɔːˈθɒrɪtətɪv
    availability | tính sẵn có | əˌveɪləˈbɪlɪti
    await | chờ đợi | əˈweɪt
    awe | sự kính sợ | ɔː
    axe | cái rìu | æks
    axis | trục | ˈæksɪs
    backup | sao lưu, dự phòng | ˈbækˌʌp
    backwards | về phía sau | ˈbækwɜːdz
    backyard | sân sau | bækˈjɑːd
    badge | huy hiệu | bædʒ
    balanced | cân bằng | ˈbælənst
    balky | bướng bỉnh
    ballad | bài dân ca, ballad | ˈbæləd
    ballet | múa ba lê | ˈbæleɪ
    ballot | lá phiếu, cuộc bỏ phiếu | ˈbælət
    ban | cấm | bæn
    banker | chủ ngân hàng | ˈbæŋkəː
    bankrupt | phá sản | ˈbæŋkrəpt
    bankruptcy | sự phá sản | ˈbæŋkrʌpsi
    barbershop | tiệm cắt tóc nam
    barley | lúa mạch | ˈbɑːli
    barn | nhà kho nông trại | bɑːn
    barometer | khí áp kế | bəˈrɒmɪtə
    barren | cằn cỗi | ˈbærən
    barrier | rào chắn, chướng ngại | ˈbæriə
    bartender | người pha chế rượu | ˈbɑːˌtendə
    bathhouse | nhà tắm công cộng
    battlefield | chiến trường | ˈbætəlˌfiːld
    beagle | chó săn beagle | ˈbiːɡəl
    beak | mỏ chim | biːk
    beam | tia sáng, xà ngang | biːm
    bearing | phương hướng, cách cư xử | ˈbeərɪŋ
    beautify | làm đẹp | ˈbjuːtɪfaɪ
    bellow | gầm lên, rống | ˈbeləʊ
    belongings | đồ đạc cá nhân
    beneficial | có lợi | ˌbenɪˈfɪʃəl
    benevolence | lòng nhân từ | bəˈnevələns
    berry | quả mọng | ˈberi
    bestow | ban tặng | bɪˈstəʊ
    bestseller | sách bán chạy
    betray | phản bội | bɪˈtreɪ
    bewilder | làm bối rối | bɪˈwɪldə
    bewilderment | sự bối rối | bɪˈwɪldəmənt
    bid | đặt giá, trả giá | bɪd
    bidding | sự đặt giá | ˈbɪdɪŋ
    bikini | bộ đồ bơi hai mảnh | bɪˈkiːni
    billion | tỉ
    bind | trói, buộc | baɪnd
    bio | tiểu sử | baɪəʊ
    biological | thuộc sinh học | ˌbaɪəˈlɒdʒɪkəl
    biotechnology | công nghệ sinh học | ˌbaɪəʊˌtekˈnɒlədʒi
    birdcage | lồng chim
    birthplace | nơi sinh
    bitterly | một cách cay đắng | ˈbɪtəli
    bizarre | kỳ quặc | bɪˈzɑː
    blade | lưỡi dao | bleɪd
    blast | vụ nổ, luồng gió mạnh | blɑːst
    blaze | ngọn lửa lớn | bleɪz
    blindly | một cách mù quáng | ˈblaɪndli
    blindness | chứng mù | ˈblaɪndnəs
    blink | chớp mắt | blɪŋk
    bloodstream | dòng máu | ˈblʌdstrɪim
    bloody | đẫm máu
    blooming | đang nở hoa | ˈbluːmɪŋ
    blossom | hoa, nở hoa | ˈblɒsəm
    blur | làm mờ | blɜː
    blurt | buột miệng nói | blɜːt
    boiling | đang sôi | ˈbɔɪlɪŋ
    bolt | chốt, bu lông | bɒlt
    bombard | bắn phá, oanh tạc | ˈbɒmˌbɑːd
    bomber | máy bay ném bom | ˈbɒmə
    bombing | vụ ném bom | ˈbɒmɪŋ
    bony | gầy gò, nhiều xương | ˈbəʊni
    bookish | ham đọc sách | ˈbʊkɪʃ
    booklet | cuốn sách nhỏ | ˈbʊklət
    bookmark | dấu trang | ˈbʊkmɑːk
    boost | tăng cường, thúc đẩy
    booth | gian hàng, buồng | buːð
    bossy | hách dịch | ˈbɒsi
    botany | thực vật học | ˈbɒtəni
    bothered | bận tâm, khó chịu
    bothersome | phiền toái | ˈbɒðəsəm
    bourbon | rượu bourbon | ˈbɜːbən
    boxer | võ sĩ quyền anh | ˈbɒksə
    bracket | dấu ngoặc, giá đỡ | ˈbrækɪt
    brag | khoe khoang | bræɡ
    bravery | lòng dũng cảm | ˈbreɪvəri
    breakable | dễ vỡ | ˈbreɪkəbəl
    breakdown | sự hỏng hóc, sự suy sụp | ˈbreɪkdaʊn
    breakup | sự chia tay | ˈbreɪkʌp
    breathtaking | ngoạn mục, đẹp nghẹt thở
    breezy | có gió mát | ˈbriːzi
    brewery | nhà máy bia | ˈbruːəri
    brilliantly | một cách xuất sắc
    broadband | băng thông rộng | ˈbrɔːdbænd
    broadcaster | phát thanh viên | ˈbrɔːdˌkɑːstə
    broaden | mở rộng | brɔːdn
    broadly | nói chung, rộng rãi | ˈbrɔːdli
    brochure | tờ rơi, sách giới thiệu | ˈbrəʊʃə
    browse | duyệt, xem lướt | braʊz
    browser | trình duyệt | ˈbraʊzə
    bruise | vết bầm | bruːz
    bud | nụ, chồi | bʌd
    bulimia | chứng cuồng ăn | buˈlimiə
    bully | bắt nạt | ˈbʊli
    bumper | cản xe | ˈbʌmpə
    bun | bánh bao nhỏ, búi tóc | bʌn
    burdensome | nặng nề, gánh nặng | ˈbɜːdənsəm
    bureaucracy | bộ máy quan liêu | bjʊəˈrɒkrəsi
    burglary | vụ trộm đột nhập | ˈbɜːɡləri
    burgle | trộm đột nhập | bɜːɡl
    burial | lễ chôn cất | ˈberiəl
    bustle | sự nhộn nhịp | ˈbʌsəl
    bustling | nhộn nhịp | ˈbʌslɪŋ
    buzz | tiếng vo ve
    cable | dây cáp | ˈkeɪbəl
    calmly | một cách bình tĩnh | ˈkɑːmli
    candidate | ứng viên | ˈkændɪdət
    cane | gậy, cây mía | keɪn
    cannonball | đạn đại bác | ˈkænənˌbɔːl
    canon | quy tắc, giáo luật | ˈkænən
    capability | khả năng | ˌkeɪpəˈbɪlɪti
    caption | chú thích | ˈkæpʃən
    captive | tù nhân, bị giam giữ | ˈkæptɪv
    caravan | đoàn lữ hành, xe nhà di động
    carbon | cacbon | ˈkɑːbən
    cardboard | bìa cứng | ˈkɑːdbɔːd
    cardigan | áo len cài khuy | ˈkɑːdɪɡən
    carefree | vô tư | ˈkeəfriː
    caring | chu đáo, quan tâm | ˈkeərɪŋ
    carnival | lễ hội hóa trang | ˈkɑːnɪvəl
    carpool | đi chung xe | ˈkɑːpuːl
    carve | khắc, chạm, cắt (thịt) | kɑːv
    cascade | thác nước nhỏ | kæsˈkeɪd
    cast | dàn diễn viên, ném | kɑːst
    casually | một cách tình cờ, thoải mái | ˈkæʒʊəli
    catalogue | danh mục | ˈkætəˌlɒɡ
    catastrophe | thảm họa | kəˈtæstrəfi
    catastrophic | thảm khốc | kætəˈstrɒfɪk
    catchy | bắt tai, dễ nhớ | ˈkætʃi
    categorisation | sự phân loại
    catering | dịch vụ ăn uống | ˈkeɪtərɪŋ
    cathedral | nhà thờ lớn | kəˈθiːdrəl
    cease | ngừng, chấm dứt | siːs
    ceiling | trần nhà | ˈsiːlɪŋ
    cellar | hầm chứa | ˈselə
    cellist | nghệ sĩ cello | ˈtʃelɪst
    cello | đàn cello | ˈtʃeləʊ
    cemetery | nghĩa trang | ˈsemɪˌtri
    centigrade | độ C, bách phân
    certificate | giấy chứng nhận | səˈtɪfɪkɪt
    certification | sự chứng nhận | ˌsɜːtɪfɪˈkeɪʃən
    certify | chứng nhận | ˈsɜːtɪfaɪ
    chancellor | thủ tướng, hiệu trưởng | ˈtʃɑːnsələ
    chaotic | hỗn loạn | keɪˈɒtɪk
    charming | duyên dáng, quyến rũ | ˈtʃɑːmɪŋ
    cheat | gian lận | tʃiːt
    checkpoint | trạm kiểm soát
    cheeky | láo xược, trơ tráo | ˈtʃiːki
    cheerfully | một cách vui vẻ | ˈtʃɪəfəli
    cheerfulness | sự vui vẻ | ˈtʃɪəfəlnəs
    chemotherapy | hóa trị liệu | ˌkiːməʊˈθerəpi
    cherished | được trân trọng | ˈtʃerɪʃt
    cherry | quả anh đào | ˈtʃeri
    chew | nhai | tʃuː
    childish | trẻ con | ˈtʃaɪldɪʃ
    chimney | ống khói | ˈtʃɪmni
    chip | mảnh vụn, khoai tây chiên | tʃɪp
    chop | chặt, băm | tʃɒp
    chunk | khúc, mảng lớn | tʃʌŋk
    circuit | mạch điện, vòng quanh | ˈsɜːkɪt
    circuitry | hệ thống mạch điện | ˈsɜːkɪtri
    circumstance | hoàn cảnh | ˈsɜːkəmstns
    citywide | toàn thành phố | ˈsɪtiˌwaɪd
    clam | con trai, nghêu | klæm
    clap | vỗ tay | klæp
    clarify | làm rõ | ˈklærɪfaɪ
    classification | sự phân loại
    clause | mệnh đề, điều khoản | klɔːz
    clearness | sự rõ ràng
    clerical | văn phòng, thuộc giáo sĩ | ˈklerɪkəl
    client | khách hàng | klaɪənt
    clog | làm tắc nghẽn | klɒɡ
    closure | sự đóng cửa, kết thúc | ˈkləʊʒə
    clothing | quần áo | ˈkləʊðɪŋ
    clumsy | vụng về | ˈklʌmzi
    coaching | huấn luyện
    coalition | liên minh | kəʊəˈlɪʃən
    coarse | thô, nhám | kɔːs
    coastline | đường bờ biển
    cocktail | cocktail | ˈkɒkteɪl
    cocoa | ca cao | ˈkəʊkəʊ
    coconut | quả dừa | ˈkəʊkənʌt
    coherence | sự mạch lạc | kəʊˈhɪərəns
    coincide | trùng khớp | ˌkəʊɪnˈsaɪd
    coincidence | sự trùng hợp | kəʊˈɪnsɪdəns
    collector | người sưu tầm | kəˈlektə
    collocation | cụm từ kết hợp | ˌkɒləˈkeɪʃən
    colon | dấu hai chấm, ruột kết | ˈkəʊlən
    colonial | thuộc địa | kəˈləʊniəl
    coma | hôn mê | ˈkəʊmə
    comfortably | một cách thoải mái | ˈkʌmftəbli
    commander | chỉ huy | kəˈmɑːndə
    commerce | thương mại | ˈkɒmɜːs
    commission | hoa hồng, ủy ban | kəˈmɪʃən
    commonwealth | khối thịnh vượng chung | ˈkɒmənˌwelθ
    communicative | cởi mở, giao tiếp | kəˈmjuːnɪkətɪv
    commute | đi làm hằng ngày | kəˈmjuːt
    compassion | lòng trắc ẩn | kəmˈpæʃən
    compassionate | giàu lòng trắc ẩn | kəmˈpæʃənət
    compatible | tương thích | kəmˈpætəbəl
    compensate | đền bù | ˈkɒmpənseɪt
    compensation | sự bồi thường | ˌkɒmpənˈseɪʃən
    competence | năng lực | ˈkɒmpətəns
    competent | có năng lực | ˈkɒmpətənt
    compile | biên soạn, tổng hợp | kəmˈpaɪl
    completion | sự hoàn thành | kəmˈpliːʃən
    complexion | nước da
    complexity | sự phức tạp | kəmˈpleksɪti
    component | thành phần, linh kiện | kəmˈpəʊnənt
    comprehension | sự hiểu, đọc hiểu | ˌkɒmprɪˈhenʃn
    compress | nén, ép | ˈkɒmpres
    compression | sự nén | kəmˈpreʃən
    compulsory | bắt buộc | kəmˈpʌlsəri
    compute | tính toán | kəmˈpjuːt
    conceal | giấu, che giấu | kənˈsiːl
    concede | thừa nhận, nhượng bộ | kənˈsiːd
    conceit | sự tự phụ | kənˈsiːt
    conceivable | có thể hình dung | kənˈsiːvəbl
    conceive | hình dung, thụ thai | kənˈsiːv
    conception | quan niệm, sự thụ thai | kənˈsepʃən
    concerning | liên quan đến | kənˈsɜːnɪŋ
    concession | sự nhượng bộ | kənˈseʃən
    concrete | bê tông, cụ thể | ˈkɒnkriːt
    condemn | lên án, kết án | kənˈdem
    conductor | nhạc trưởng, chất dẫn
    cone | hình nón | kəʊn
    conference | hội nghị | ˈkɒnfrəns
    conferencing | họp trực tuyến
    confess | thú nhận | kənˈfes
    confession | lời thú nhận | kənˈfeʃən
    confidently | một cách tự tin | ˈkɒnfɪdəntli
    confine | giam giữ, giới hạn | ˈkɒnfaɪn
    confront | đối mặt | kənˈfrʌnt
    conjunction | liên từ | kənˈdʒʌŋkʃn
    conquest | cuộc chinh phục | ˈkɒŋkwest
    conscience | lương tâm | ˈkɒnʃəns
    consciousness | ý thức | ˈkɒnʃəsnəs
    consent | sự đồng ý | kənˈsent
    considerably | đáng kể | kənˈsɪdərəbli
    considering | xét thấy, xét rằng | kənˈsɪdərɪŋ
    consistent | nhất quán
    consolation | sự an ủi | ˌkɒnsəˈleɪʃən
    console | an ủi | ˈkɒnsəʊl
    constant | liên tục, không đổi | ˈkɒnstənt
    consult | tham khảo ý kiến | ˈkɒnsʌlt
    consultant | chuyên gia tư vấn | kənˈsʌltənt
    contaminate | làm ô nhiễm | kənˈtæmɪneɪt
    contemporary | đương đại | kənˈtemprəri
    contempt | sự khinh miệt | kənˈtempt
    contract | hợp đồng | ˈkɒntrækt
    contradict | mâu thuẫn, phản bác | ˌkɒntrəˈdɪkt
    contradiction | sự mâu thuẫn | ˌkɒntrəˈdɪkʃən
    contradictory | mâu thuẫn | ˌkɒntrəˈdɪktri
    controversy | sự tranh cãi | kənˈtrɒvəsi
    conveniently | một cách tiện lợi | kənˈviːnɪəntli
    convention | hội nghị, quy ước | kənˈvenʃən
    converse | trò chuyện, ngược lại | kənˈvɜːs
    conversely | ngược lại | kənˈvɜːsli
    conversion | sự chuyển đổi | kənˈvɜːʃn
    convert | chuyển đổi | kənˈvɜːt
    convinced | tin chắc | kənˈvɪnst
    cooperate | hợp tác | kəʊˈɒpəreɪt
    cooperation | sự hợp tác | kəʊˌɒpəˈreɪʃən
    cooperative | hợp tác, hợp tác xã
    cope | đối phó, xoay xở | kəʊp
    copper | đồng (kim loại) | ˈkɒpə
    coral | san hô | ˈkɒrəl
    core | lõi, cốt lõi | kɔː
    cornerstone | nền tảng, đá tảng | ˈkɔːnəstəʊn
    cornet | kèn cornet | ˈkɔːnɪt
    corona | vầng hào quang, vành nhật hoa | kəˈrəʊnə
    corporal | hạ sĩ, thuộc cơ thể | ˈkɔːprəl
    corporate | thuộc công ty | ˈkɔːpərət
    corporation | tập đoàn | ˌkɔːpəˈreɪʃən
    correctness | sự chính xác
    correspond | tương ứng, trao đổi thư | ˌkɒrɪˈspɒnd
    correspondence | thư từ, sự tương ứng | ˌkɒrɪˈspɒndəns
    correspondent | phóng viên | ˌkɒrɪˈspɒndənt
    corresponding | tương ứng | ˌkɒrəˈspɒndɪŋ
    corridor | hành lang | ˈkɒrɪdɔː
    corrupt | tham nhũng | kəˈrʌpt
    corruption | sự tham nhũng | kəˈrʌpʃən
    cosiness | sự ấm cúng
    costly | đắt đỏ | ˈkɒstli
    cosy | ấm cúng | ˈkəʊzi
    cottage | nhà tranh, nhà nhỏ nông thôn | ˈkɒtɪdʒ
    countryman | đồng hương | ˈkʌntrimən
    countrywide | toàn quốc | ˌkʌntriˈwaɪd
    courtesy | sự lịch sự | ˈkɜːtəsi
    coward | kẻ hèn nhát | kaʊəd
    cowardly | hèn nhát | ˈkaʊədli
    crab | con cua | kræb
    crack | vết nứt, làm nứt | kræk
    craftsman | thợ thủ công | ˈkrɑːftsmən
    crater | miệng núi lửa | ˈkreɪtə
    crawl | bò, trườn | krɔːl
    crease | nếp gấp | kriːs
    creation | sự sáng tạo | ˈkriˈeɪʃən
    creatively | một cách sáng tạo | kriˈeɪtɪvli
    creek | con lạch | kriːk
    creepy | rùng rợn | ˈkriːpi
    crew | thủy thủ đoàn, phi hành đoàn | kruː
    cripple | làm tàn phế | krɪpl
    critically | một cách nghiêm trọng, phê bình | ˈkrɪtɪkəli
    criticism | lời chỉ trích | ˈkrɪtɪsɪzm
    crocodile | cá sấu | ˈkrɒkədaɪl
    crossly | một cách cáu kỉnh
    crucial | then chốt | ˈkruːʃəl
    cruelly | một cách tàn nhẫn | ˈkruːəli
    cruelty | sự tàn nhẫn | ˈkruːlti
    crystallise | kết tinh
    cube | khối lập phương | kjuːb
    cubism | trường phái lập thể | ˈkjuːbɪzəm
    cuff | cổ tay áo | kʌf
    culmination | đỉnh điểm | ˌkʌlmɪˈneɪʃən
    culturally | về mặt văn hóa
    curl | lọn tóc xoăn | kɜːl
    cursor | con trỏ chuột | ˈkɜːsə
    cyberaddict | người nghiện mạng
    cybercafe | quán cà phê internet
    cybercrime | tội phạm mạng
    cyberpet | thú cưng ảo
    cyberschool | trường học trực tuyến
    cyberspace | không gian mạng | ˈsaɪbəˌspeɪs
    cyclist | người đi xe đạp | ˈsaɪklɪst
    daft | ngớ ngẩn | dɑːft
    dandelion | bồ công anh | ˈdændɪˌlaɪən
    darling | người yêu dấu | ˈdɑːlɪŋ
    dash | lao nhanh, dấu gạch ngang | dæʃ
    data | dữ liệu | ˈdɑːtə
    database | cơ sở dữ liệu
    dated | lỗi thời | ˈdeɪtɪd
    dawn | bình minh | dɔːn
    daytime | ban ngày | ˈdeɪtaɪm
    dearly | rất nhiều, đắt giá | ˈdɪəli
    debit | khoản ghi nợ | ˈdebɪt
    decade | thập kỷ | ˈdekeɪd
    decay | mục nát, phân hủy | dɪˈkeɪ
    deceive | lừa dối | dɪˈsiːv
    decent | tử tế, khá tốt | ˈdiːsənt
    deceptive | đánh lừa | dɪˈseptɪv
    decisive | quyết định, dứt khoát | dɪˈsaɪsɪv
    deck | boong tàu, bộ bài | dek
    decomposition | sự phân hủy | diːˌkɒmpəˈzɪʃən
    decorate | trang trí | ˈdekəreɪt
    decoration | đồ trang trí | ˌdekəˈreɪʃən
    decorative | để trang trí | ˈdekərətɪv
    dedication | sự cống hiến | ˌdedɪˈkeɪʃən
    deduce | suy ra | dɪˈdʒuːs
    deduction | sự suy luận, khoản khấu trừ | dɪˈdʌkʃən
    deem | cho rằng, coi là | diːm
    deer | con nai | dɪə
    deficit | thâm hụt | ˈdefɪsɪt
    deforestation | nạn phá rừng | dɪˌfɒrɪsˈteɪʃən
    defy | thách thức, bất chấp | dɪˈfaɪ
    dehumanise | tước bỏ nhân tính
    delegate | đại biểu | ˈdelɪɡət
    deliberately | cố ý | dɪˈlɪbrətli
    delicacy | món ngon, sự tinh tế | ˈdelɪkəsi
    delicately | một cách tinh tế | ˈdelɪkətli
    demanding | đòi hỏi khắt khe | dɪˈmɑːndɪŋ
    demolish | phá dỡ | dɪˈmɒlɪʃ
    denim | vải denim | ˈdenɪm
    dense | dày đặc | dens
    densely | dày đặc | ˈdensli
    dental | thuộc răng | ˈdentəl
    dependable | đáng tin cậy | dɪˈpendəbəl
    deputy | phó, người đại diện | ˈdepjəti
    descend | đi xuống | dɪˈsend
    descriptive | mô tả | dɪˈskrɪptɪv
    desirable | đáng mong muốn | dɪˈzaɪərəbəl
    desktop | máy tính để bàn | ˈdeskˌtɒp
    desolation | cảnh hoang tàn | ˌdesəˈleɪʃən
    desperately | một cách tuyệt vọng | ˈdesprətli
    desperation | sự tuyệt vọng | ˌdespəˈreɪʃən
    despise | khinh thường | dɪˈspaɪz
    destiny | số phận | ˈdestɪni
    detach | tách ra, gỡ ra | dɪˈtætʃ
    detachment | sự tách rời, sự thờ ơ | dɪˈtætʃmənt
    detailed | chi tiết | dɪˈteɪld
    detect | phát hiện | dɪˈtekt
    determined | quyết tâm | dɪˈtɜːmɪnd
    determiner | từ hạn định | dɪˈtɜːmɪnə
    developing | đang phát triển | dɪˈveləpɪŋ
    devil | ma quỷ
    devote | cống hiến, dành hết cho | dɪˈvəʊt
    devoted | tận tụy | dɪˈvəʊtəd
    dictator | nhà độc tài | dɪkˈteɪtə
    digest | tiêu hóa | daɪˈdʒest
    dignify | làm cho xứng đáng | ˈdɪɡnɪfaɪ
    dignity | phẩm giá | ˈdɪɡnɪti
    dilemma | thế tiến thoái lưỡng nan | daɪˈlemə
    dim | mờ, tối mờ | dɪm
    dime | đồng mười xu | daɪm
    dimension | chiều, kích thước | daɪˈmenʃən
    dip | nhúng, ngâm | dɪp
    diphtheria | bệnh bạch hầu | dɪfˈθɪəriə
    diploma | bằng tốt nghiệp | dɪˈpləʊmə
    diplomat | nhà ngoại giao | ˈdɪpləmæt
    disappearance | sự biến mất | dɪsəˈpɪərəns
    disapproval | sự không tán thành | dɪsəˈpruːvəl
    disapprove | không tán thành | dɪsəˈpruːv
    discharge | xả, cho xuất viện | dɪsˈtʃɑːdʒ
    disciple | môn đồ | dɪˈsaɪpəl
    discipline | kỷ luật | ˈdɪsɪplɪn
    disconnect | ngắt kết nối | dɪskəˈnekt
    discredit | làm mất uy tín | dɪsˈkredɪt
    discriminate | phân biệt đối xử | dɪˈskrɪmɪneɪt
    disgrace | sự ô nhục | dɪsˈɡreɪs
    disguise | sự cải trang | dɪsˈɡaɪz
    dishonesty | sự không trung thực | dɪsˈɒnɪsti
    disillusion | làm vỡ mộng | dɪsɪˈluːʒən
    dismiss | sa thải, bác bỏ | dɪzˈmɪs
    disorder | sự rối loạn | dɪsˈɔːdə
    disorderly | lộn xộn | dɪsˈɔːdəli
    disorganised | thiếu tổ chức | dɪsˈɔːɡənaɪzd
    dispensable | không cần thiết | dɪsˈpensəbəl
    displace | thay thế, di dời | dɪsˈpleɪs
    displeasure | sự không hài lòng | dɪsˈpleʒə
    disposal | sự vứt bỏ, xử lý | dɪsˈpəʊzəl
    disposition | tính khí
    dispute | cuộc tranh chấp | dɪˈspjuːt
    disqualify | truất quyền | dɪsˈkwɒlɪfaɪ
    disregard | phớt lờ, coi thường | dɪsrɪˈɡɑːd
    disrupt | làm gián đoạn | dɪsˈrʌpt
    dissatisfaction | sự không hài lòng | dɪsˌsætɪsˈfækʃən
    dissatisfied | không hài lòng | dɪsˈsætɪsˌfaɪd
    dissident | người bất đồng chính kiến | ˈdɪsɪdənt
    distinguished | xuất sắc, lỗi lạc | dɪˈstɪŋɡwɪʃt
    distortion | sự bóp méo | dɪsˈtɔːʃən
    distract | làm xao nhãng | dɪˈstrækt
    distraction | sự xao nhãng | dɪsˈtrækʃən
    distressing | đau lòng | dɪˈstresɪŋ
    distributor | nhà phân phối
    diversion | sự chuyển hướng, trò giải trí | daɪˈvɜːʃən
    divert | chuyển hướng | daɪˈvɜːt
    divided | bị chia rẽ
    division | sự chia, phép chia
    divorce | ly hôn | dɪˈvɔːs
    dock | bến tàu | dɒk
    domestic | trong nhà, nội địa | dəˈmestɪk
    dominate | thống trị, chi phối | ˈdɒmənət
    donate | quyên tặng | dəˈneɪt
    donation | khoản quyên góp | dəʊˈneɪʃən
    donkey | con lừa | ˈdɒŋki
    doom | số phận bi thảm | duːm
    doorkeeper | người gác cửa
    doorway | ô cửa ra vào | ˈdɔːweɪ
    dorm | ký túc xá | dɔːm
    dormitory | ký túc xá | ˈdɔːmɪtri
    dose | liều lượng | dəʊs
    doubly | gấp đôi | ˈdʌbli
    doubtful | đáng ngờ, nghi ngờ | ˈdaʊtfəl
    dove | chim bồ câu | dəʊv
    downfall | sự sụp đổ | ˈdaʊnfɔːl
    downsize | thu nhỏ quy mô | ˈdaʊnsaɪz
    dowry | của hồi môn | ˈdaʊəri
    drain | cống thoát nước, rút cạn
    dramatically | một cách đột ngột, kịch tính
    drapery | rèm vải | ˈdreɪpəri
    draught | luồng gió lùa | drɑːft
    dread | nỗi sợ hãi | dred
    dreadful | kinh khủng | dredfl
    dreamy | mơ màng | ˈdriːmi
    drinkable | uống được | ˈdrɪŋkəbəl
    droop | rũ xuống | druːp
    dropout | người bỏ học
    drought | hạn hán | draʊt
    duel | cuộc đấu tay đôi | ˈˈdʒuːəl
    dumb | câm, ngốc
    duplicate | bản sao
    duplication | sự sao chép | djuːplɪˈkeɪʃən
    dwarf | người lùn | dwɔːf
    dye | thuốc nhuộm | daɪ
    dynamic | năng động | daɪˈnæmɪk
    eagerly | một cách háo hức | ˈiːɡəli
    eagle | chim đại bàng | ˈiːɡəl
    earnings | thu nhập
    ease | sự dễ dàng, sự thoải mái | iːz
    eastward | về phía đông | ˈiːstwəd
    ecologically | về mặt sinh thái
    ecologist | nhà sinh thái học | iːˈkɒlədʒɪst
    economical | tiết kiệm | ˌiːkəˈnɒmɪkəl
    economist | nhà kinh tế học | ɪˈkɒnəmɪst
    ecstatic | ngây ngất | ekˈstætɪk
    edit | biên tập | ˈedɪt
    editorial | bài xã luận | ˌedɪˈtɔːrɪəl
    educated | có học thức | ˈedʒəkeɪtɪd
    educator | nhà giáo dục | ˈedʒʊkeɪtə
    effectively | một cách hiệu quả | ɪˈfektɪvli
    effectiveness | tính hiệu quả | ɪˈfektɪvnɪs
    elect | bầu chọn | ɪˈlekt
    elective | tự chọn | ɪˈlektɪv
    electrician | thợ điện | ɪˌlekˈtrɪʃn
    electronically | bằng điện tử | ˌelekˈtrɒnɪkli
    electronics | điện tử học | ˌelekˈtrɒnɪks
    elegance | sự thanh lịch | ˈelɪɡəns
    elegant | thanh lịch | ˈeləɡənt
    elegantly | một cách thanh lịch
    elemental | thuộc nguyên tố, cơ bản | eləˈmentəl
    eligible | đủ điều kiện | ˈelɪdʒɪbəl
    elite | giới tinh hoa | ɪˈliːt
    eloquence | tài hùng biện | ˈeləkwəns
    embassy | đại sứ quán | ˈembəsi
    embrace | cái ôm, ôm
    emergence | sự xuất hiện | ɪˈmɜːdʒns
    emphatically | một cách dứt khoát | ɪmˈfætɪkli
    employ | thuê, sử dụng | ɪmˈplɔɪ
    employee | nhân viên | ˌemplɔɪˈiː
    employer | người sử dụng lao động | ɪmˈplɔɪə
    endlessly | không ngừng | ˈendləsli
    endorse | tán thành, chứng thực | ɪnˈdɔːs
    endurance | sức chịu đựng | ɪnˈdjʊərəns
    enduring | bền bỉ, lâu dài | ɪnˈdjʊərɪŋ
    enforce | thực thi | ɪnˈfɔːs
    engagement | lễ đính hôn, cuộc hẹn | ɪnˈɡeɪdʒmənt
    engulf | nhấn chìm | ɪŋˈɡʌlf
    enquire | hỏi, tìm hiểu | enˈkwaɪə
    enrol | đăng ký học
    enterprise | doanh nghiệp | ˈentəˌpraɪz
    entertaining | giải trí, thú vị | ˌentərˈteɪnɪŋ
    enthusiastically | một cách nhiệt tình
    entitle | cho quyền, đặt tên | ɪnˈtaɪtəl
    entrepreneur | doanh nhân | ˌɒntrəprəˈnɜː
    environmentally | về mặt môi trường
    equation | phương trình | ɪˈkweɪʒən
    equip | trang bị | ɪˈkwɪp
    equity | sự công bằng, vốn cổ phần
    erect | dựng, thẳng đứng | ɪˈrekt
    erupt | phun trào | ɪˈrʌpt
    eruption | sự phun trào | ɪˈrʌpʃən
    essayist | nhà tiểu luận
    essentially | về cơ bản | ɪˈsenʃəli
    estate | điền trang, tài sản | ɪˈsteɪt
    estimated | ước tính
    eternally | mãi mãi | ɪˈtɜːnəli
    ethic | đạo đức | ˈeθɪk
    ethnic | thuộc dân tộc | ˈeθnɪk
    evacuate | sơ tán | ɪˈvækjueɪt
    evacuation | sự sơ tán | ɪˌvækjuˈeɪʃən
    evaluation | sự đánh giá | ɪˌvæljuˈeɪʃn
    everlasting | vĩnh cửu | ˌevəˈlɑːstɪŋ
    evidently | rõ ràng là | ˈevɪdəntli
    evil | xấu xa, ác | ˈiːvəl
    evolution | sự tiến hóa | ˌiːvəˈluːʃn
    evolve | tiến hóa, phát triển | ɪˈvɒlv
    exactness | sự chính xác
    exaggeration | sự phóng đại | ɪɡˌzædʒəˈreɪʃən
    exalt | tôn vinh | ɪɡˈzɒlt
    examinee | thí sinh | ɪɡˌzæmɪˈniː
    exceed | vượt quá | ɪkˈsiːd
    excel | xuất sắc, vượt trội | ɪkˈsel
    exception | ngoại lệ | əkˈsepʃən
    exceptional | đặc biệt xuất sắc | ɪkˈsepʃənəl
    exceptionally | đặc biệt | ɪkˈsepʃənəli
    excessive | quá mức | ɪkˈsesɪv
    exclaim | kêu lên | ekˈskleɪm
    exclude | loại trừ | ɪksˈkluːd
    exclusion | sự loại trừ | ɪksˈkluːʒən
    exclusively | một cách độc quyền | ɪkˈskluːsɪvli
    excursion | chuyến tham quan | ɪkˈskɜːʃən
    execute | thực hiện, xử tử
    executive | điều hành, giám đốc điều hành | ɪɡˈzekjʊtɪv
    exhaust | khí thải, làm kiệt sức | ɪɡˈzɔːst
    exhausting | mệt nhoài | ɪɡˈzɔstɪŋ
    exhaustion | sự kiệt sức | ɪɡˈzɔːstʃən
    exhibit | trưng bày | ɪɡˈzɪbɪt
    exile | sự lưu đày | ˈeɡˌzaɪl
    existing | hiện có | ɪɡˈzɪstɪŋ
    exotic | kỳ lạ, ngoại lai | ɪɡˈzɒtɪk
    expansion | sự mở rộng | ɪkˈspænʃən
    expectation | sự mong đợi | ˌekspekˈteɪʃən
    expected | được mong đợi | ɪkˈspektɪd
    explode | phát nổ | ɪkˈspləʊd
    exploit | khai thác, bóc lột | ˈeksplɔɪt
    explorer | nhà thám hiểm | ekˈsplɔːrə
    explosive | chất nổ, dễ nổ | ekˈspləʊsɪv
    export | xuất khẩu | ˈekspɔːt
    expressive | giàu biểu cảm | ɪkˈspresɪv
    exquisite | tinh xảo | ɪkˈskwɪzɪt
    extension | sự mở rộng, máy nhánh | ɪkˈstenʃən
    extensive | rộng lớn | ɪkˈstensɪv
    external | bên ngoài | ɪkˈstɜːnəl
    extract | trích xuất | ˈekstrækt
    extraordinarily | một cách phi thường
    exultant | hân hoan | ɪɡˈzʌltənt
    eyebrow | lông mày | ˈaɪˌbraʊ
    eyelash | lông mi | ˈaɪlæʃ
    eyelid | mí mắt | ˈaɪlɪd
    fabric | vải | ˈfæbrɪk
    fabulous | tuyệt vời | ˈfæbjʊləs
    facilities | cơ sở vật chất | fəˈsɪlɪtiz
    factor | yếu tố | ˈfæktə
    faculty | khoa, giảng viên | ˈfækəlti
    faith | niềm tin | feɪθ
    falter | chùn bước, loạng choạng | ˈfɒltə
    fame | danh tiếng | feɪm
    familiarise | làm quen
    fantastically | một cách tuyệt vời
    fascinated | bị cuốn hút | ˈfæsɪneɪtɪd
    fascination | sự cuốn hút
    fatal | chết người
    fate | số phận | feɪt
    faulty | bị lỗi | ˈfɒlti
    fearsome | đáng sợ | ˈfɪəsəm
    feat | kỳ tích | fiːt
    federal | liên bang | ˈfedərəl
    feedback | phản hồi | ˈfiːdˌbæk
    ferryboat | phà | ˈferiˌbəʊt
    fibre | sợi | ˈfaɪbə
    fictional | hư cấu | ˈfɪkʃənəl
    fierce | dữ dội | fɪəs
    fighting | cuộc chiến đấu | ˈfaɪtɪŋ
    figurative | nghĩa bóng | ˈfɪɡərətɪv
    filial | thuộc đạo làm con | ˈfɪliəl
    financially | về mặt tài chính
    finely | một cách tinh xảo, mịn | ˈfaɪnli
    fingernail | móng tay
    firearm | súng cầm tay | ˈfaɪərˌɑːm
    fireplace | lò sưởi | ˈfaɪəpleɪs
    firmness | sự vững chắc | ˈfɜːmnəs
    firstly | trước hết | ˈfɜrstli
    fiscal | thuộc tài chính | ˈfɪskəl
    fixed | cố định
    flame | ngọn lửa | fleɪm
    flap | vỗ (cánh), nắp | flæp
    flaw | khuyết điểm | flɔː
    flawless | hoàn hảo | ˈflɔːləs
    flax | cây lanh | flæks
    flee | chạy trốn | fliː
    fleet | hạm đội, đội xe | fliːt
    flesh | thịt | fleʃ
    flexibility | sự linh hoạt | ˌfleksɪˈbɪlɪti
    flexibly | một cách linh hoạt
    flip | lật, tung | flɪp
    fluency | sự trôi chảy | ˈfluːənsi
    fluid | chất lỏng | ˈfluːɪd
    flutter | vỗ cánh, rung rinh | ˈflʌtə
    follower | người theo dõi | ˈfɒləʊə
    folly | sự điên rồ | ˈfɒli
    fondly | một cách trìu mến | ˈfɒndli
    foolishly | một cách ngu ngốc | ˈfuːlɪʃli
    footnote | chú thích cuối trang | ˈfʊtˌnəʊt
    forcefully | một cách mạnh mẽ
    foreman | đốc công | ˈfɔːmən
    foresee | thấy trước | fɔːˈsiː
    forestry | lâm nghiệp
    formation | sự hình thành, đội hình | fɔːˈmeɪʃn
    formerly | trước đây | ˈfɔːməli
    forthcoming | sắp tới | fɔːθˈkʌmɪŋ
    foul | hôi thối, phạm lỗi | faʊl
    found | thành lập | faʊnd
    fox | con cáo | fɒks
    fragrance | hương thơm
    frankly | thẳng thắn | fræŋkli
    frantically | một cách cuống cuồng | ˈfræntɪkli
    fraud | sự gian lận | frɔːd
    freak | người kỳ quặc | friːk
    friendly | thân thiện | ˈfrendli
    frigate | tàu khu trục nhỏ | ˈfrɪɡət
    frontier | biên giới | ˈfrʌntɪə
    frugal | tiết kiệm | ˈfruːɡəl
    fulfil | hoàn thành, thực hiện | fʊlˈfɪl
    fume | khói độc | fjuːm
    functional | thiết thực, có chức năng | ˈfʌŋktʃənəl
    functionality | chức năng
    funk | nhạc funk | fʌŋk
    funky | sôi động, độc đáo | fʌŋki
    furious | giận dữ | ˈfjʊəriəs
    furiously | một cách giận dữ | ˈfjʊəriəsli
    furore | làn sóng phản ứng dữ dội | fʊˈrɔːri
    gaiety | sự vui vẻ | ˈɡeɪəti
    gambling | cờ bạc | ˈɡæmblɪŋ
    gang | băng nhóm
    gangster | tên cướp, găngxtơ | ˈɡæŋstəː
    gardener | người làm vườn | ˈɡɑːdnə
    gasp | thở hổn hển | ɡɑːsp
    gateway | cổng vào | ˈɡeɪtˌweɪ
    gaudy | lòe loẹt | ˈɡɔːdi
    gaze | cái nhìn chằm chằm
    gear | thiết bị, bánh răng | ɡɪə
    generalisation | sự khái quát hóa
    generalise | khái quát hóa
    generosity | sự hào phóng | ˌdʒenəˈrɒsɪti
    generously | một cách hào phóng
    genius | thiên tài | ˈdʒiːniəs
    genre | thể loại | ˈʒɒnrə
    gently | nhẹ nhàng
    genuine | thật, chân thật | ˈdʒenjuɪn
    genuinely | một cách chân thành | ˈdʒenjuɪnli
    geographic | thuộc địa lý | dʒiəˈɡræfɪk
    germ | vi trùng, mầm | dʒɜːm
    getaway | chuyến đi nghỉ, cuộc tẩu thoát
    ghetto | khu ổ chuột | ˈɡetəʊ
    giveaway | quà tặng miễn phí
    glacis | dốc thoải trước pháo đài | ˈɡleɪsɪs
    glamourous | quyến rũ, lộng lẫy
    glare | ánh chói, cái nhìn trừng | ɡleə
    gleam | tia sáng lấp lánh | ɡliːm
    glee | niềm hân hoan | ɡliː
    globally | trên toàn cầu | ˈɡləʊbəli
    glocal | toàn cầu hóa theo địa phương | ɡləʊkl
    gloomy | u ám, ảm đạm | ˈɡluːmi
    glorify | ca ngợi, tôn vinh | ˈɡlɔːrɪfaɪ
    glow | ánh sáng rực | ɡləʊ
    goat | con dê | ɡəʊt
    god | thần, chúa | ɡɒd
    godly | sùng đạo | ˈɡɒdli
    goodwill | thiện chí | ˌɡʊdˈwɪl
    gorge | hẻm núi | ɡɔːdʒ
    governmental | thuộc chính phủ | ˌɡʌvnˈmentl
    gracefulness | vẻ duyên dáng
    grain | hạt, ngũ cốc | ɡreɪn
    grand | hùng vĩ, nguy nga | ɡrænd
    graphically | một cách sinh động
    grasp | sự nắm chặt, sự hiểu | ɡrɑːsp
    gravestone | bia mộ
    gravitation | lực hấp dẫn | ˌɡrævɪˈteɪʃən
    greatness | sự vĩ đại | ˈɡreɪtnəs
    grief | nỗi đau buồn | ɡriːf
    grieve | đau buồn, thương tiếc | ɡriːv
    grim | dữ tợn, ảm đạm | ɡrɪm
    grin | nụ cười toe toét | ɡrɪn
    grip | sự nắm chặt | ɡrɪp
    gross | thô tục, tổng | ɡrəʊs
    growing | đang lớn lên, tăng dần | ɡrəʊɪŋ
    guerrilla | du kích | ɡəˈrɪlə
    guideline | nguyên tắc hướng dẫn
    gulp | ngụm, sự nuốt ực | ɡʌlp
    gum | kẹo cao su, lợi
    gunshot | tiếng súng | ˈɡʌnʃɒt
    guts | ruột, lòng can đảm
    gymnastic | thuộc thể dục | dʒɪmˈnæstɪk
    habitant | cư dân | ˈhæbɪtənt
    hail | mưa đá | heɪl
    hairy | nhiều lông | ˈheəri
    handicap | khuyết tật, điều bất lợi | ˈhændikæp
    handicraft | đồ thủ công | ˈhændɪkræft
    handout | tờ phát tay, đồ cứu trợ | ˈhændaʊt
    handrail | tay vịn
    hardware | phần cứng, đồ ngũ kim | ˈhɑːdˌweə
    harmless | vô hại | ˈhɑːmləs
    harrow | cái bừa | ˈhærəʊ
    haste | sự vội vàng | heɪst
    hastily | vội vàng | ˈheɪstɪli
    hatching | nét gạch bóng | ˈhætʃɪŋ
    haunting | ám ảnh
    hay | cỏ khô | heɪ
    hazardous | nguy hiểm
    headquarters | trụ sở chính | ˌhedˈkɔːtəz
    heap | đống
    heartbreaking | đau lòng
    heartwarming | ấm lòng
    hedge | hàng rào cây | hedʒ
    helicopter | trực thăng | ˈheliˌkɒptə
    hell | địa ngục | hel
    helper | người giúp đỡ
    hemp | cây gai dầu | hemp
    herb | thảo mộc
    heritage | di sản | ˈherɪtɪdʒ
    hesitation | sự do dự | ˌhezɪˈteɪʃən
    hijack | cướp (máy bay, xe) | ˈhaɪdʒæk
    hilarious | cực kỳ hài hước | hɪˈleəriəs
    hint | gợi ý | hɪnt
    holder | người giữ, vật đựng | ˈhəʊldə
    hollow | rỗng | ˈhɒləʊ
    holocaust | cuộc tàn sát hàng loạt | ˈhɒləˌkɔːst
    homeward | về nhà | ˈhəʊmwəd
    hone | mài giũa | həʊn
    honourable | đáng kính
    hood | mũ trùm đầu, nắp capô | hʊd
    hook | cái móc | hʊk
    hospice | trại an dưỡng | ˈhɒspɪs
    hospitable | hiếu khách | hɒsˈpɪtəbl
    hospitalise | nhập viện
    hospitality | lòng hiếu khách | ˌhɒspɪˈtælɪti
    hourly | hằng giờ | ˈaʊəli
    housekeeper | quản gia | ˈhaʊskiːpə
    housemaster | thầy phụ trách ký túc xá
    housewife | bà nội trợ
    hover | lơ lửng | ˈhɒvə
    hugely | cực kỳ, vô cùng | ˈhjuːdʒli
    humane | nhân đạo | hjuːˈmeɪn
    humanise | nhân đạo hóa
    humanist | nhà nhân văn
    humble | khiêm tốn | ˈhʌmbəl
    humbug | trò bịp bợm | ˈhʌmbʌɡ
    humiliate | làm nhục | hjuːˈmɪliˌeɪt
    humiliating | nhục nhã | hjuːˈmɪliˌeɪtɪŋ
    humiliation | sự sỉ nhục | hjuːˌmɪliˈeɪʃən
    hunting | sự săn bắn | ˈhʌntɪŋ
    hush | làm im lặng | hʌʃ
    hybrid | lai | ˈhaɪbrɪd
    hygiene | vệ sinh | ˈhʌɪˌdʒiːn
    hyperbole | lời nói phóng đại | haɪˈpɜːbəli
    hyphen | dấu gạch nối | ˈhaɪfən
    iceman | người bán đá
    icon | biểu tượng | ˈaɪkɒn
    icy | lạnh như băng | ˈaɪsi
    ideally | lý tưởng nhất | aɪˈdɪəli
    identical | giống hệt | ɪˈdentɪkl
    identification | sự nhận dạng
    identify | nhận ra, xác định | aɪˈdentɪfaɪ
    ideology | hệ tư tưởng | ˌaɪdiːˈɒlədʒiː
    idiot | đồ ngốc | ˈɪdiət
    idle | nhàn rỗi, lười | aɪdl
    idolise | thần tượng hóa
    ignorance | sự thiếu hiểu biết | ˈɪɡnərəns
    ignorant | dốt nát, không biết | ˈɪɡnərənt
    illustration | hình minh họa | ˌɪləsˈtreɪʃən
    imagery | hình ảnh | ˈɪmɪdʒri
    imitation | sự bắt chước, đồ giả | ɪmɪˈteɪʃən
    immerse | nhúng, ngâm | ɪˈmɜːs
    immigrant | người nhập cư | ˈɪmɪɡrənt
    immoral | trái đạo đức | ɪˈmɒrəl
    immortal | bất tử | ɪˈmɔːtəl
    immortality | sự bất tử | ˌɪmɔːˈtæləti
    impartial | công bằng, vô tư | ɪmˈpɑrʃəl
    impatiently | sốt ruột | ɪmˈpeɪʃəntli
    imperative | mệnh lệnh, bắt buộc | ɪmˈperətɪv
    impermanent | tạm thời
    implement | công cụ, thực hiện | ˈɪmpləment
    imply | ngụ ý | ɪmˈplaɪ
    impolite | bất lịch sự | ɪmpəˈlaɪt
    impolitely | bất lịch sự
    import | nhập khẩu | ˈɪmpɔːt
    impose | áp đặt | ɪmˈpəʊz
    impossibility | điều bất khả thi | ɪmˌpɒsɪˈbɪliti
    impractical | không thực tế | ɪmˈpræktɪkəl
    impressed | ấn tượng | ɪmˈprest
    impressionism | chủ nghĩa ấn tượng | ɪmˈpreʃənɪzəm
    impressionist | họa sĩ ấn tượng
    imprison | bỏ tù | ɪmˈprɪzən
    imprisonment | sự bỏ tù | ɪmˈprɪznmənt
    improbable | khó xảy ra | ɪmˈprɒbəbl
    improperly | không đúng cách
    improved | được cải thiện | ɪmˈpruːvd
    impulse | sự bốc đồng, xung lực | ˈɪmpʌls
    impulsive | bốc đồng | ɪmˈpʌlsɪv
    inaccurate | không chính xác | ɪnˈækjʊrət
    inadequate | không đủ, thiếu | ɪnˈædəkwɪt
    inanimate | vô tri vô giác | ɪnˈænɪmət
    inborn | bẩm sinh | ˈɪnbɔːn
    incense | hương, nhang | ˈɪnsens
    incur | gánh chịu | ɪnˈkɜː
    incurable | không thể chữa khỏi | ˌɪnˈkjʊərəbl
    indebted | mang ơn, mắc nợ | ɪnˈdetɪd
    indent | thụt đầu dòng | ˈɪndent
    independently | một cách độc lập | ˌɪndɪˈpendəntli
    indescribable | không thể tả được | ɪndɪˈskraɪbəbl
    index | chỉ mục, chỉ số | ˈɪndeks
    indifferent | thờ ơ | ɪnˈdɪfrənt
    indignity | sự sỉ nhục | ɪnˈdɪɡnɪti
    indispensable | không thể thiếu | ˌɪndɪˈspensəbəl
    indulge | nuông chiều | ɪnˈdʌldʒ
    indulgent | dễ dãi, nuông chiều | ɪnˈdʌldʒənt
    industrialise | công nghiệp hóa
    ineffective | không hiệu quả
    inert | trơ, ì | ɪnˈɜːt
    inexperienced | thiếu kinh nghiệm | ɪnəkˈspɪəriənst
    infant | trẻ sơ sinh | ˈɪnfənt
    infect | lây nhiễm | ɪnˈfekt
    infected | bị nhiễm
    infectious | dễ lây | ɪnˈfekʃəs
    infer | suy ra | ɪnˈfɜː
    inference | sự suy luận | ˈɪnfərəns
    inflammation | chứng viêm | ɪnfləˈmeɪʃən
    inflammatory | gây viêm, kích động | ɪnˈflæmətri
    inflate | bơm phồng | ɪnˈfleɪt
    inflation | lạm phát | ɪnˈfleɪʃn
    influential | có ảnh hưởng | ɪnflʊˈenʃəl
    influenza | bệnh cúm | ˌɪnfluˈenzə
    informal | thân mật, không chính thức | ɪnˈfɔːml
    infringe | vi phạm | ɪnˈfrɪndʒ
    infringement | sự vi phạm | ɪnˈfrɪndʒmənt
    inhabit | cư trú | ɪnˈhæbɪt
    inherit | thừa kế | ɪnˈherɪt
    initiative | sáng kiến | ɪˈnɪʃətɪv
    injection | mũi tiêm | ɪnˈdʒekʃən
    injured | bị thương | ˈɪndʒəd
    innate | bẩm sinh | ɪˈneɪt
    innocently | ngây thơ, vô tội | ˈɪnəsəntli
    innovative | đổi mới, sáng tạo | ɪnˈnɒvətɪv
    input | đầu vào | ˈɪnpʊt
    inseparable | không thể tách rời | inˈseprəbl
    inspect | kiểm tra | ɪnˈspekt
    inspector | thanh tra | ɪnˈspektəː
    inspirational | truyền cảm hứng | ˌɪnspəˈreɪʃənəl
    instantly | ngay lập tức | ˈɪnstəntli
    instil | truyền dần vào | ɪnˈstɪl
    instinct | bản năng | ˈɪnstɪŋkt
    institution | tổ chức, cơ quan | ˌɪnstɪˈtʃuːʃən
    instruct | hướng dẫn, chỉ thị | ɪnˈstrʌkt
    insufficient | không đủ | ɪnsəˈfɪʃənt
    insult | lời xúc phạm | ɪnˈsʌlt
    integrate | hòa nhập, tích hợp | ˈɪntɪɡreɪt
    intellectual | trí tuệ, trí thức | ˌɪntəˈlektʃʊəl
    intent | chăm chú, ý định | ɪnˈtent
    interactive | tương tác | ˌɪntəˈræktɪv
    interfere | can thiệp | ˌɪntəˈfɪə
    interior | nội thất, bên trong | ɪnˈtɪərɪə
    interpersonal | giữa người với người
    interpret | giải thích, phiên dịch | ɪnˈtɜːprɪt
    interpretation | cách diễn giải | ɪnˌtɜːprəˈteɪʃən
    interpreter | thông dịch viên | ɪnˈtɜːprɪtə
    interruption | sự gián đoạn | ˌɪntəˈrʌpʃən
    intersection | ngã tư | ˈɪntərˌsekʃən
    intimate | thân mật | ˈɪntɪmət
    intransitive | nội động (từ) | ɪnˈtrænsətɪv
    intravenous | tiêm tĩnh mạch | ɪntrəˈviːnəs
    intrude | xâm phạm | ɪnˈtruːd
    intruder | kẻ đột nhập | ɪnˈtruːdə
    intrusion | sự xâm nhập | ɪnˈtruːʒən
    invariable | không đổi | ɪnˈveəriəbl
    invariably | luôn luôn | ɪnˈveəriəbli
    inventor | nhà phát minh | ɪnˈventə
    investigator | điều tra viên | ɪnˈvestɪˌɡeɪtəː
    investment | sự đầu tư | ɪnˈvestmənt
    investor | nhà đầu tư | ɪnˈvestə
    invisible | vô hình | ɪnˈvɪzəbl
    invitingly | một cách hấp dẫn
    invoke | viện dẫn, cầu khẩn | ɪnˈvəʊk
    involvement | sự tham gia, sự liên quan
    ironically | một cách mỉa mai | aɪˈrɒnɪkli
    irrational | phi lý | ɪˈræʃnəl
    irresistible | không thể cưỡng lại | ˌɪrɪˈzɪstəbəl
    irresistibly | không thể cưỡng lại
    irresponsible | vô trách nhiệm | ˌɪrɪˈspɒnsəbəl
    irritated | bực bội | ˈɪrɪteɪtɪd
    irritating | gây khó chịu | ˈɪərɪteɪtɪŋ
    irritation | sự bực mình | ˌɪrɪˈteɪʃən
    islander | người sống ở đảo | ˈaɪləndə
    italicise | in nghiêng | ɪˈtælɪsaɪz
    itch | ngứa | ɪtʃ
    jaw | hàm | dʒɔː
    jealously | ghen tị
    jeopardise | gây nguy hiểm
    jeweller | thợ kim hoàn
    journalism | nghề báo | ˈdʒɜːnlɪzəm
    judo | môn judo | ˈdʒuːdəʊ
    juror | bồi thẩm viên | ˈdʒʊərə
    jury | bồi thẩm đoàn | ˈdʒʊəri
    justify | biện minh | ˈdʒʌstɪfaɪ
    kangaroo | chuột túi | ˌkæŋɡəˈruː
    karaoke | karaoke | ˈkæriˌəʊki
    keen | say mê, sắc bén | kiːn
    keeper | người giữ, người trông coi | ˈkiːpə
    kerosene | dầu hỏa | ˈkerəsiːn
    keystroke | lần gõ phím
    kneel | quỳ
    knot | nút thắt | nɒt
    knowingly | cố ý
    known | được biết đến | nəʊn
    label | nhãn | ˈleɪbəl
    labourer | người lao động | ˈleɪbərə
    lame | què, khập khiễng | leɪm
    lance | cây giáo | lɑːns
    landing | sự hạ cánh, chiếu nghỉ | ˈlændɪŋ
    landlady | bà chủ nhà | ˈlænˌleɪdi
    landslide | sạt lở đất | ˈlænslaɪd
    lap | lòng, vòng đua | læp
    laptop | máy tính xách tay | ˈlæptɒp
    lark | chim sơn ca | lɑːk
    laser | tia laser | ˈleɪzə
    lastly | cuối cùng | ˈlɑːstli
    laundry | đồ giặt, tiệm giặt
    lava | dung nham | ˈlɑːvə
    lawmaker | nhà lập pháp
    lawn | bãi cỏ | lɔːn
    lawsuit | vụ kiện | ˈlɔːˌsuːt
    layabout | kẻ lười nhác | ˈleɪəˌbaʊt
    leaflet | tờ rơi | ˈliːflɪt
    leak | chỗ rò rỉ | liːk
    learning | việc học | ˈlɜːnɪŋ
    lease | hợp đồng thuê | liːs
    leash | dây xích (chó) | liːʃ
    lecturer | giảng viên | ˈlektʃərə
    leek | tỏi tây | liːk
    legend | huyền thoại
    legendary | huyền thoại | ˈledʒəndri
    legislate | ban hành luật | ˈledʒɪsˌleɪt
    legislation | pháp luật
    legislative | lập pháp | ˈledʒɪslətɪv
    legislator | nhà lập pháp | ˈledʒɪˌsleɪtə
    legislature | cơ quan lập pháp | ˈledʒɪsləˌtʃʊə
    legitimate | hợp pháp | lɪˈdʒɪtɪmət
    leisurely | thong thả | ˈleʒəli
    lengthen | kéo dài | ˈleŋθən
    lengthy | dài dòng
    leopard | con báo | ˈlepəd
    lest | kẻo, phòng khi
    liberal | tự do, phóng khoáng | ˈlɪbrəl
    lick | liếm | lɪk
    lid | nắp
    lifeless | vô hồn, không sự sống | ˈlaɪfləs
    lifetime | cả cuộc đời | ˈlaɪftaɪm
    lighten | làm nhẹ, làm sáng | laɪtn
    lighting | ánh sáng, hệ thống chiếu sáng | ˈlaɪtɪŋ
    likewise | cũng vậy | ˈlaɪkˌwaɪz
    limb | chi, tay chân | lɪm
    linen | vải lanh | ˈlɪnɪn
    liner | tàu khách lớn
    ling | cá tuyết dài | lɪŋ
    linger | nán lại | ˈlɪŋɡə
    listener | người nghe | ˈlɪsənə
    literal | theo nghĩa đen | ˈlɪtrəl
    literally | theo nghĩa đen | ˈlɪtərəli
    litter | rác vứt bừa bãi
    loan | khoản vay | ləʊn
    lobby | sảnh, nhóm vận động | ˈlɒbi
    loneliness | sự cô đơn
    loosely | lỏng lẻo | ˈluːsli
    lousy | tệ hại | ˈlaʊzi
    lower | hạ thấp | ləʊə
    lowland | vùng đất thấp
    lucrative | sinh lợi | ˈluːkrətɪv
    lush | tươi tốt
    luxurious | sang trọng | lʌɡˈʒʊəriəs
    lyrics | lời bài hát | ˈlɪrɪks
    madam | quý bà
    madame | bà (tiếng Pháp) | məˈdæm
    madness | sự điên rồ | ˈmædnəs
    maestro | nhạc trưởng, bậc thầy
    magnify | phóng đại | ˈmæɡnɪfaɪ
    malady | bệnh tật | ˈmælədi
    malaria | bệnh sốt rét | məˈleəriə
    mamma | mẹ | ˈmæmə
    mango | quả xoài | ˈmæŋɡəʊ
    manipulate | thao túng | məˈnɪpjʊleɪt
    mansion | dinh thự | ˈmænʃən
    manual | thủ công, sổ tay | ˈmænjəl
    manufacture | sự sản xuất | ˌmænjʊˈfæktʃə
    manufacturer | nhà sản xuất | ˌmænjʊˈfæktʃərə
    manufacturing | ngành sản xuất | ˌmænjʊˈfæktʃərɪŋ
    marathon | cuộc chạy ma-ra-tông | ˈmærəθən
    margin | lề, biên độ | ˈmɑːdʒɪn
    marketing | tiếp thị | ˈmɑːkɪtɪŋ
    mask | mặt nạ | mɑːsk
    massage | mát-xa | ˈmæsɑːʒ
    masseur | người mát-xa | məˈsɜː
    master | bậc thầy, chủ | ˈmɑːstə
    masterpiece | kiệt tác | ˈmɑːstəˌpiːs
    mastery | sự thành thạo | ˈmɑːstəri
    mate | bạn, bạn đời | meɪt
    mathematical | thuộc toán học | ˌmæθˈmætɪkəl
    mature | trưởng thành | məˈtjʊə
    mausoleum | lăng mộ | ˌmɔːzəˈliːəm
    means | phương tiện, cách thức | miːnz
    mechanise | cơ giới hóa | ˈmekənaɪz
    media | truyền thông | ˈmiːdiə
    mediaeval | thuộc thời trung cổ | ˌmediˈiːvəl
    medication | thuốc men | medɪˈkeɪʃən
    mediocre | tầm thường | ˌmiːdɪˈəʊkə
    melody | giai điệu | ˈmelədi
    memorial | đài tưởng niệm | məˈmɔːriəl
    mentor | người cố vấn | ˈmentɔː
    merchandise | hàng hóa | ˈmɜːtʃənˌdaɪs
    mercy | lòng thương xót | ˈmɜːsi
    merge | hợp nhất | mɜːdʒ
    merger | sự sáp nhập | ˈmɜːdʒə
    messenger | người đưa tin | ˈmesəndʒə
    metaphor | ẩn dụ | ˈmetəfə
    metric | thuộc hệ mét | ˈmetrɪk
    micro | vi mô, siêu nhỏ | ˈmaɪkrəʊ
    microbe | vi khuẩn | ˈmaɪkrəʊb
    microcomputer | máy vi tính
    micrometre | micromet | ˈmaɪkrəˌmiːtə
    microorganism | vi sinh vật | ˌmaɪkrəʊˈɔːɡəˌnɪzm
    microphone | micro | ˈmaɪkrəˌfəʊn
    microscope | kính hiển vi | ˈmaɪkrəˌskəʊp
    microscopic | siêu nhỏ | ˌmaɪkrəˈskɒpɪk
    microscopy | kính hiển vi học | maɪˈkrɒskəpi
    microwave | lò vi sóng | ˈmaɪkrəʊˌweɪv
    midst | giữa, trong lúc | mɪdst
    mighty | hùng mạnh | ˈmaɪti
    migration | sự di cư | maɪˈɡreɪʃn
    mill | nhà máy, cối xay | mɪl
    millimetre | milimét
    millionaire | triệu phú | ˌmɪliəˈneə
    mimic | bắt chước | ˈmɪmɪk
    miniature | thu nhỏ | ˈmɪnɪtʃə
    minister | bộ trưởng | ˈmɪnɪstə
    mint | cây bạc hà | mɪnt
    misconception | quan niệm sai
    misfortune | điều bất hạnh | mɪsˈfɔːtʃuːn
    misleading | gây hiểu lầm | mɪsˈliːdɪŋ
    missile | tên lửa | ˈmɪsaɪl
    mist | sương mù nhẹ | mɪst
    mistreat | ngược đãi | mɪsˈtriːt
    mistrustful | hay nghi ngờ
    misunderstand | hiểu lầm | mɪsʌndəˈstænd
    mixture | hỗn hợp | ˈmɪkstʃə
    mobility | tính di động | məˈbɪlɪti
    mock | chế giễu, giả | mɒk
    modernisation | sự hiện đại hóa
    modernise | hiện đại hóa | ˈmɒdənaɪz
    modest | khiêm tốn
    modification | sự sửa đổi | ˌmɒdɪfɪˈkeɪʃən
    mogul | ông trùm | ˈməʊɡəl
    momentarily | trong chốc lát | ˈməʊməntərəli
    momentary | chốc lát | ˈməʊməntri
    monastery | tu viện | ˈmɒnəstri
    moody | thất thường | ˈmuːdi
    moonlight | ánh trăng | ˈmuːnlaɪt
    moonscape | cảnh bề mặt mặt trăng
    morality | đạo đức | məˈrælɪti
    morally | về mặt đạo đức | ˈmɒrəli
    mortal | phàm trần, chết người | ˈmɔːtəl
    mortar | vữa, cối giã | ˈmɔːtə
    mortgage | khoản thế chấp | ˈmɔːɡɪdʒ
    mortify | làm xấu hổ | ˈmɔːtɪfaɪ
    motion | chuyển động | ˈməʊʃən
    motivated | có động lực
    motorbike | xe máy | ˈməʊtəˌbaɪk
    motorist | người lái ô tô | ˈməʊtərɪst
    mould | khuôn, nấm mốc | məʊld
    mournful | buồn thảm | ˈmɔːnfəl
    moustache | ria mép
    mover | người di chuyển, người chuyển nhà | ˈmuːvə
    moving | cảm động | ˈmuːvɪŋ
    muddy | lầy lội | ˈmʌdi
    multiple | nhiều, bội | ˈmʌltɪpəl
    multiply | nhân lên | ˈmʌltɪplaɪ
    mumble | lầm bầm
    murmur | tiếng rì rầm | ˈmɜːmə
    muse | trầm ngâm | mjuːz
    mutability | tính biến đổi | ˌmjuːtəˈbɪlɪti
    mutable | có thể thay đổi | ˈmjuːtəbəl
    mutter | lẩm bẩm | ˈmʌtə
    mutton | thịt cừu | mʌtn
    mystify | làm bối rối | ˈmɪstɪfaɪ
    nano | nano | ˈnænəʊ
    narcissistic | tự luyến | ˌnɑːsɪˈsɪstɪk
    narrator | người kể chuyện | nəˈreɪtə
    narrowly | suýt soát | ˈnærəʊli
    nationwide | toàn quốc | ˌneɪʃənˈwaɪd
    naughty | nghịch ngợm | ˈnɔːti
    naval | thuộc hải quân | ˈneɪvəl
    navigate | điều hướng | ˈnævɪɡeɪt
    navigation | sự điều hướng | nævɪˈɡeɪʃən
    navy | hải quân | ˈneɪvi
    neat | gọn gàng | niːt
    necessarily | nhất thiết | ˈnesəsərɪli
    necessity | sự cần thiết | nɪˈsesəti
    needless | không cần thiết | ˈniːdləs
    needy | túng thiếu | ˈniːdi
    negatively | tiêu cực | ˈneɡətɪvli
    neglect | sự bỏ bê | nɪˈɡlekt
    neighbouring | lân cận
    neither | không cái nào | ˈnaɪðə
    nerve | dây thần kinh | nɜːv
    nerves | sự căng thẳng | nɜːvz
    nervously | lo lắng
    netsurfer | người lướt mạng
    neurosis | chứng loạn thần kinh | nʊˈrəʊsɪs
    newscaster | người đọc bản tin
    newsworthy | đáng đưa tin
    nicely | tử tế, đẹp đẽ | ˈnaɪsli
    nightclub | hộp đêm | ˈnʌɪtklʌb
    nightmare | cơn ác mộng | ˈnaɪtmeə
    nobility | giới quý tộc | nəʊˈbɪlɪti
    noble | cao quý | ˈnəʊbəl
    nobleman | nhà quý tộc | ˈnəʊblmən
    nomad | dân du mục | ˈnəʊmæd
    nomination | sự đề cử | ˌnɒmɪˈneɪʃən
    nominee | người được đề cử | ˌnɒmɪˈniː
    nonprofessional | không chuyên nghiệp
    northward | về phía bắc | ˈnɔːθwəd
    nostril | lỗ mũi | ˈnɒstrɪl
    nought | số không | nɔːt
    nourish | nuôi dưỡng
    nourishment | chất dinh dưỡng | ˈnʌrɪʃmənt
    novelty | sự mới lạ | ˈnɒvəlti
    nuisance | điều phiền toái | ˈnjuːsəns
    numerical | bằng số | nuːˈmerɪkəl
    nursery | nhà trẻ, vườn ươm | ˈnɜːsəri
    nut | hạt, quả hạch | nʌt
    nutshell | vỏ hạt | ˈnʌtʃel
    oath | lời thề | əʊθ
    obedience | sự vâng lời | əˈbiːdɪəns
    obedient | ngoan ngoãn | əˈbiːdɪənt
    obey | vâng lời | əʊˈbeɪ
    obituary | cáo phó | əˈbɪtʃʊri
    obligation | nghĩa vụ | ˌɒblɪˈɡeɪʃn
    observer | người quan sát | əbˈzɜːvə
    obsess | ám ảnh | əbˈses
    obsession | nỗi ám ảnh | əbˈseʃən
    obsessive | ám ảnh | əbˈsesɪv
    odd | kỳ lạ, lẻ | ɒd
    offence | sự xúc phạm, tội
    offend | xúc phạm | əˈfend
    offender | người phạm tội | əˈfendə
    offhand | tùy tiện
    offshore | ngoài khơi | ɒfˈʃɔː
    ointment | thuốc mỡ | ɔɪntmnt
    olive | quả ô liu | ˈɒlɪv
    openly | công khai
    operator | người vận hành | ˈɒpəˌreɪtə
    opponent | đối thủ | əˈpəʊnənt
    optimism | sự lạc quan | ˈɒptɪmɪzəm
    optimist | người lạc quan | ˈɒptɪmɪst
    optimistic | lạc quan | ˌɒptɪˈmɪstɪk
    optional | tùy chọn | ˈɒpʃənəl
    orator | nhà hùng biện | ˈɒrətə
    orchestral | thuộc dàn nhạc
    orchid | hoa lan | ˈɔːkɪd
    organiser | người tổ chức
    originality | tính độc đáo | əˌrɪdʒɪˈnælɪti
    originally | ban đầu | əˈrɪdʒɪnəli
    originate | bắt nguồn | əˈrɪdʒɪneɪt
    ornament | đồ trang trí | ˈɔːnəmənt
    ounce | ao-xơ | aʊns
    outback | vùng hẻo lánh
    outbreak | sự bùng phát | ˈaʊtbreɪk
    outcome | kết quả | ˈaʊtkʌm
    outdistance | bỏ xa
    outdo | vượt trội hơn
    outfit | bộ trang phục | ˈaʊtfɪt
    outgrow | lớn vượt quá | ˌaʊtˈɡrəʊ
    outing | chuyến đi chơi | ˈaʊtɪŋ
    outlet | cửa thoát, cửa hàng | ˈaʊtlet
    outlive | sống lâu hơn | aʊtˈlɪv
    outlook | triển vọng | ˈaʊtˌlʊk
    outpatient | bệnh nhân ngoại trú | ˈaʊtˌpeɪʃnt
    output | sản lượng, đầu ra | ˈaʊtpʊt
    outrage | sự phẫn nộ
    outrageous | quá đáng | aʊtˈreɪdʒəs
    outshine | làm lu mờ | aʊtˈʃaɪn
    outsider | người ngoài cuộc | ˌaʊtˈsaɪdər
    outskirts | vùng ngoại ô | ˈaʊtskɜːts
    outwardly | bề ngoài | ˈaʊtwədli
    oval | hình bầu dục | ˈəʊvəl
    overall | tổng thể | ˌəʊvəˈrɔːl
    overboard | rơi xuống nước | ˈəʊvəˌbɔːd
    overbook | đặt quá chỗ
    overcoat | áo khoác ngoài | ˈəʊvəkəʊt
    overemphasise | nhấn mạnh quá mức
    overestimate | đánh giá quá cao | ˌəʊvərˈestɪmeɪt
    overhear | nghe lỏm
    overlap | sự chồng lên nhau | ˌəʊvəˈlæp
    overlook | bỏ sót, nhìn ra | ˈəʊvəˌlʊk
    overly | quá mức
    overshadow | làm lu mờ | ˌəʊvəˈʃædəʊ
    oversize | quá khổ
    overstep | vượt quá | ˌəʊvəˈstep
    overtake | vượt qua | əʊvəːˈteɪk
    overthrow | lật đổ | əʊvəˈθrəʊ
    overtime | làm thêm giờ | ˈəʊvətaɪm
    overturn | lật úp | ˌəʊvəˈtɜːn
    ow | ối | aʊ
    owl | con cú | aʊl
    ox | con bò đực | ɒks
    ozone | ôzôn | ˈəʊzəʊn
    pa | bố | pɑː
    packed | chật cứng | pækt
    packet | gói nhỏ | ˈpækɪt
    pad | tấm đệm, tập giấy | pæd
    paintbrush | cọ vẽ | ˈpeɪntˌbrʌʃ
    pallet | pa-lét | ˈpælɪt
    pandemic | đại dịch | pænˈdemɪk
    panel | bảng điều khiển, tấm | ˈpænəl
    papaya | đu đủ | pəˈpaɪə
    paperless | không dùng giấy
    paperwork | giấy tờ
    parade | cuộc diễu hành | pəˈrɑːd
    paradox | nghịch lý | ˈpærəˌdɒks
    paralysis | chứng liệt
    paramedic | nhân viên cấp cứu | ˌpærəˈmedɪk
    paratrooper | lính dù | ˈpærətruːpə
    parliament | quốc hội | ˈpɑːləmənt
    participation | sự tham gia | pɑːˌtɪsɪˈpeɪʃən
    particle | hạt, phần tử | ˈpɑːtɪkl
    particular | cụ thể, đặc biệt | pəˈtɪkjʊlə
    partisan | người ủng hộ, du kích | ˈpɑːtɪˌzæn
    partnership | quan hệ đối tác | ˈpɑːtnəʃɪp
    passionate | đam mê | ˈpæʃənɪt
    passionately | say đắm | ˈpæʃənətli
    pastor | mục sư | ˈpɑːstə
    pastoral | thuộc đồng quê | ˈpɑːstərəl
    patch | miếng vá | pætʃ
    patiently | kiên nhẫn | ˈpeɪʃəntli
    patriot | người yêu nước | ˈpeɪtriət
    patriotic | yêu nước | pætriˈɒtɪk
    patriotism | lòng yêu nước | ˈpætriəˌtɪzəm
    patron | khách quen, nhà bảo trợ | ˈpeɪtrən
    pave | lát đường | peɪv
    pavement | vỉa hè | peɪvmnt
    paw | bàn chân thú | pɔː
    pawnbroker | chủ tiệm cầm đồ | ˈpɔːnˌbrəʊkə
    pawnshop | tiệm cầm đồ | ˈpɔːnʃɒp
    payment | khoản thanh toán | ˈpeɪmənt
    peacefully | yên bình | ˈpiːsfəli
    peach | quả đào | piːtʃ
    peak | đỉnh | piːk
    pearl | ngọc trai | pɜːl
    pebble | viên sỏi | ˈpebəl
    pedal | bàn đạp | ˈpedəl
    pedantic | thông thái rởm | pəˈdæntɪk
    pedestrian | người đi bộ | pəˈdestriən
    peel | vỏ | piːl
    peep | cái nhìn lén | piːp
    peer | người ngang hàng | pɪə
    peg | cái chốt, cái móc | peɡ
    penalise | phạt
    penalty | hình phạt | ˈpenəlti
    penetrate | xuyên qua | ˈpenɪtreɪt
    penicillin | pê-ni-xi-lin | ˌpenɪˈsɪlɪn
    pension | lương hưu | ˈpenʃən
    pentagon | hình ngũ giác | ˈpentəɡən
    perceive | nhận thấy | pəˈsiːv
    percentage | tỷ lệ phần trăm
    perception | nhận thức | pəˈsepʃn
    permanence | sự lâu dài | ˈpɜmənəns
    permeate | thấm vào | ˈpɜːmiˌeɪt
    perseverance | sự kiên trì | ˌpɜːsəˈvɪərəns
    persist | kiên trì | pəˈsɪst
    persistence | sự kiên trì | pəˈsɪstns
    persistent | dai dẳng | pəˈsɪstənt
    personification | sự nhân cách hóa
    personify | nhân cách hóa | pəˈsɒnɪfaɪ
    personnel | nhân sự | pɜːsəˈnel
    perspiration | mồ hôi | ˌpɜːspəˈreɪʃən
    persuasion | sự thuyết phục | pəˈsweɪʒn
    pessimist | người bi quan | ˈpesɪmɪst
    pessimistic | bi quan | ˌpesəˈmɪstɪk
    petrified | sợ chết khiếp
    petty | vụn vặt | ˈpeti
    pharmacist | dược sĩ | ˈfɑrməsɪst
    phase | giai đoạn | feɪz
    philosophical | thuộc triết học | ˌfɪləˈsɒfɪkl
    physician | bác sĩ | fɪˈzɪʃn
    pi | số pi | paɪ
    pickle | đồ muối chua | ˈpɪkəl
    picky | kén chọn | ˈpɪki
    picturesque | đẹp như tranh | ˌpɪktʃəˈresk
    pillowcase | vỏ gối | ˈpɪləʊˌkeɪs
    pine | cây thông
    pint | panh (đơn vị đo) | paɪnt
    piracy | nạn cướp biển, vi phạm bản quyền | ˈpaɪrəsi
    pitch | sân thi đấu, cao độ | pɪtʃ
    plague | bệnh dịch hạch
    planning | việc lập kế hoạch | ˈplænɪŋ
    playmate | bạn chơi | ˈpleɪˌmeɪt
    playwright | nhà viết kịch | ˈpleɪˌraɪt
    plead | van nài
    plot | cốt truyện, âm mưu | plɒt
    pluck | nhổ, giật
    plum | quả mận
    plumber | thợ sửa ống nước | ˈplʌmə
    pneumonia | viêm phổi | njuˈməʊniə
    pointless | vô nghĩa | ˈpɔɪntləs
    polio | bại liệt | ˈpəʊljəʊ
    polish | đánh bóng | ˈpɒlɪʃ
    politeness | sự lịch sự | pəˈlaɪtnəs
    politically | về mặt chính trị
    polity | thể chế chính trị | ˈpɒlɪti
    polo | môn polo | ˈpəʊləʊ
    ponder | suy ngẫm | ˈpɒndə
    popularise | phổ biến hóa | ˈpɒpjʊləraɪz
    popularity | sự nổi tiếng | ˌpɒpjəˈlærɪti
    porch | hiên nhà | pɔːtʃ
    portion | phần | ˈpɔːʃən
    pose | tư thế | pəʊz
    posh | sang trọng | pɒʃ
    possessed | bị ám | pəˈzest
    postal | thuộc bưu điện | pəʊstl
    postpone | hoãn lại | pəʊstˈpəʊn
    potent | mạnh mẽ | pəʊtnt
    potentially | có tiềm năng | pəˈtenʃli
    powerfully | mạnh mẽ | ˈpaʊəfli
    practicality | tính thực tế
    practically | gần như, thực tế | ˈpræktɪkli
    prance | sự nhảy chồm | prɑːns
    prawn | con tôm | prɔːn
    precede | đi trước | prɪˈsiːd
    precisely | chính xác | prɪˈsaɪsli
    predicament | tình thế khó xử | prɪˈdɪkəmənt
    predicate | khẳng định | ˈpredɪkət
    predicative | thuộc vị ngữ | ˈpredɪkətɪv
    predictable | có thể đoán trước | prəˈdɪktəbləl
    predictive | có tính dự đoán | prɪˈdɪktɪv
    predictor | yếu tố dự báo | prɪˈdɪktə
    prefect | lớp trưởng | ˈpriːfekt
    preferable | đáng ưa hơn | ˈprefrəbl
    preferably | tốt hơn là | ˈprefrəˌbli
    prehistoric | thời tiền sử
    prehuman | thời tiền nhân loại
    preindustrial | tiền công nghiệp
    prejudge | phán xét trước
    preliminary | sơ bộ | prɪˈlɪmɪnri
    preoccupy | làm bận tâm | prɪˈɒkjupaɪ
    prescribe | kê đơn
    presenter | người dẫn chương trình | prɪˈzentə
    presidency | nhiệm kỳ tổng thống | ˈprezɪdənsi
    presidential | thuộc tổng thống | prezɪˈdenʃl
    prestige | uy tín
    prestigious | danh giá | preˈstɪdʒəs
    presumably | có lẽ
    prevail | chiếm ưu thế | prɪˈveɪl
    prevention | sự ngăn ngừa | prɪˈvenʃən
    preventive | phòng ngừa | prɪˈventɪv
    previously | trước đây | ˈpriːviəsli
    priceless | vô giá | ˈpraɪslɪs
    prick | vết châm | prɪk
    primary | chính, sơ cấp | ˈpraɪmri
    prime | chính, hàng đầu | praɪm
    prior | trước | praɪə
    privately | riêng tư | ˈpraɪvɪtli
    privilege | đặc quyền | ˈprɪvlɪdʒ
    probable | có thể xảy ra | ˈprɒbəbl
    probe | đầu dò, cuộc thăm dò | prəʊb
    procedure | thủ tục | prəˈsiːdʒə
    profile | hồ sơ, mặt nghiêng | ˈprəʊfaɪl
    profit | lợi nhuận | ˈprɒfɪt
    profitable | có lãi | ˈprɒfɪtəbl
    programmer | lập trình viên | ˈprəʊɡræmə
    programming | lập trình | ˈprəʊɡrəmɪŋ
    prohibit | cấm | prəˈhɪbɪt
    project | dự án | ˈprɒdʒekt
    projection | sự chiếu, dự phóng | prəˈdʒekʃən
    prom | dạ hội tốt nghiệp | prɒm
    prominence | sự nổi bật | ˈprɒmɪnəns
    prompt | nhanh chóng | prɒmt
    promptly | ngay lập tức | ˈprɒmptli
    proponent | người đề xướng | prəˈpəʊnənt
    proposed | được đề xuất | prəˈpəʊzd
    prose | văn xuôi | prəʊz
    prosecute | truy tố | ˈprɒsɪkjuːt
    prospect | triển vọng | ˈprɒspekt
    prosper | thịnh vượng | ˈprɒspə
    proudly | tự hào | ˈpraʊdli
    proven | đã được chứng minh | pruːvn
    province | tỉnh | ˈprɒvɪns
    provision | sự cung cấp, dự phòng | prəˈvɪʒən
    proximity | sự gần gũi | prɒkˈsɪmɪti
    psychologically | về mặt tâm lý
    psychology | tâm lý học | saɪˈkɒlədʒɪ
    publicise | quảng bá | ˈpʌblɪsaɪz
    publicity | sự quảng bá | pʌbˈlɪsɪti
    pudding | bánh pudding | ˈpʊdɪŋ
    pulse | mạch, nhịp đập | pʌls
    pumpkin | quả bí ngô | ˈpʌmpkɪn
    punch | cú đấm | pʌntʃ
    punctual | đúng giờ | ˈpʌŋktjʊəl
    punctuality | sự đúng giờ | pʌŋktjʊˈæləti
    purchase | sự mua | ˈpɜːtʃɪs
    purposeful | có mục đích | ˈpɜːpəsfəl
    pursuit | sự theo đuổi | pəˈsjuːt
    puzzled | bối rối | pʌzld
    pyjamas | bộ đồ ngủ | pɪˈdʒɑːməz
    qualification | bằng cấp, trình độ | ˌkwɒlɪfɪˈkeɪʃən
    quantify | định lượng | ˈkwɒntɪˌfaɪ
    quarantine | sự cách ly | ˈkwɒrəntiːn
    quarrel | cuộc cãi vã | kwɒrl
    quarrelsome | hay gây gổ | ˈkwɒrəlsəm
    queer | kỳ quặc | kwɪə
    query | câu hỏi, truy vấn | ˈkwɪəri
    quotable | đáng trích dẫn | ˈkwəʊtəbəl
    quotation | lời trích dẫn
    quote | trích dẫn | kwəʊt
    rack | giá đỡ | ræk
    radar | ra-đa | ˈreɪdɑː
    radiate | tỏa ra | ˈreɪdieɪt
    radical | cấp tiến, căn bản
    radically | triệt để | ˈrædɪkli
    radium | rađi | ˈreɪdɪəm
    rafter | xà nhà | ˈrɑːftə
    rag | giẻ rách | ræɡ
    rainstorm | trận mưa bão | ˈreɪnstɔːm
    rally | cuộc mít tinh | ˈræli
    ram | cừu đực, đâm húc | ræm
    ramp | dốc, đường dốc | ræmp
    ranger | kiểm lâm | ˈreɪndʒə
    rash | hấp tấp | ræʃ
    rattle | tiếng lách cách | ˈrætəl
    ravage | sự tàn phá | ˈrævɪdʒ
    reaction | phản ứng | riˈækʃən
    readily | sẵn lòng, dễ dàng | ˈredɪli
    realisation | sự nhận ra, sự thực hiện
    rear | phía sau | rɪə
    reasonably | khá, hợp lý | ˈriːzənəbli
    rebel | kẻ nổi loạn
    rebellious | nổi loạn | rəˈbeliəs
    recession | suy thoái | rɪˈseʃn
    reckon | cho rằng, tính toán | ˈrekən
    recognition | sự công nhận | ˌrekəɡˈnɪʃn
    recollect | nhớ lại | rekəˈlekt
    recollection | ký ức | rekəˈlekʃən
    recommendable | đáng giới thiệu
    recommendation | lời giới thiệu, đề xuất | ˌrekəmenˈdeɪʃən
    reconsider | xem xét lại | ˈriːkənˌsɪdə
    recreation | sự giải trí | rekriˈeɪʃən
    recruit | tuyển dụng, tuyển mộ | rɪˈkruːt
    rectangular | hình chữ nhật | rekˈtæŋɡjʊlə
    redo | làm lại | riˈduː
    redundant | thừa, dư thừa | rɪˈdʌndənt
    reed | cây sậy | riːd
    reference | sự tham khảo | ˈrefrəns
    referent | vật được nhắc đến | ˈrefrənt
    refinery | nhà máy lọc | rɪˈfaɪnərɪ
    reflective | phản chiếu | rɪˈflektɪv
    reform | cải cách | ˌriːˈfɔːm
    refrain | kiềm chế, nhịp điệp khúc | rɪˈfreɪn
    refresh | làm tươi mới | riˈfreʃ
    refuge | nơi ẩn náu | ˈrefjuːdʒ
    refugee | người tị nạn | ˈrefjʊdʒiː
    refute | bác bỏ | rɪˈfjuːt
    regardless | bất chấp | rɪˈɡɑːdlɪs
    reggae | nhạc reggae | ˈreɡeɪ
    regime | chế độ | rəˈʒiːm
    regrettably | đáng tiếc là
    regulate | điều chỉnh, quy định | ˈreɡjʊleɪt
    rehearsal | buổi diễn tập | rɪˈhɜːsl
    reinforce | củng cố, tăng cường | ˌriːɪnˈfɔːs
    reinforcement | sự tăng cường | ˌriːɪnˈfɔːsmənt
    rejection | sự từ chối | rɪˈdʒekʃən
    rejoin | tham gia lại | rɪˈdʒɔɪn
    related | có liên quan | rɪˈleɪtɪd
    relativity | thuyết tương đối | reləˈtɪvɪti
    relaxation | sự thư giãn | ˌriːlækˈseɪʃən
    relay | chạy tiếp sức | ˌriːˈleɪ
    relevant | liên quan, thích hợp | ˈreləvənt
    relic | di vật, di tích | ˈrelɪk
    relief | sự nhẹ nhõm | rɪˈliːf
    relieve | làm dịu, giảm bớt
    relieved | nhẹ nhõm | rɪˈliːvd
    remaining | còn lại | rɪˈmeɪnɪŋ
    remains | phần còn lại, di hài | rɪˈmeɪnz
    remarkably | đáng kể, đặc biệt | rɪˈmɑːkəbli
    reminder | lời nhắc nhở | rɪˈmaɪndə
    rental | tiền thuê, sự cho thuê | ˈrentəl
    reorganise | tổ chức lại
    repaint | sơn lại | riːˈpeɪnt
    repertoire | tiết mục biểu diễn | ˈrepətwɑː
    repetition | sự lặp lại | ˌrepəˈtɪʃən
    replacement | sự thay thế | rɪˈpleɪsmənt
    replica | bản sao | ˈreplɪkə
    repress | đàn áp, kìm nén | rəˈpres
    repression | sự đàn áp, kìm nén | rəˈpreʃən
    reprint | tái bản | ˈriːprɪnt
    reprove | khiển trách | rɪˈpruːv
    residence | nơi cư trú | ˈrezɪdəns
    resign | từ chức | rɪˈzaɪn
    resignation | sự từ chức | ˌrezɪɡˈneɪʃən
    resistance | sự kháng cự | rɪˈzɪstəns
    resolution | nghị quyết, quyết tâm | ˌrezəˈluʃn
    resonant | vang dội | ˈrezənənt
    respectably | một cách đáng kính
    respected | được kính trọng | rɪˈspektɪd
    respiration | sự hô hấp | respɪˈreɪʃən
    respiratory | thuộc hô hấp | rɪˈspɪrətəri
    restriction | sự hạn chế | rɪˈstrɪkʃən
    resume | tiếp tục | rɪˈzjuːm
    retailer | nhà bán lẻ
    retard | làm chậm lại | rɪˈtɑːd
    retina | võng mạc | ˈretɪnə
    retirement | sự nghỉ hưu | rəˈtaɪəmənt
    retreat | rút lui | rɪˈtriːt
    retrieve | lấy lại | rɪˈtriːv
    revelation | sự tiết lộ | ˌrevəˈleɪʃən
    revenge | sự trả thù
    revenue | doanh thu | ˈrevənjuː
    reverence | sự tôn kính | ˈrevərəns
    reverse | đảo ngược | rɪˈvɜːs
    revival | sự phục hưng | rɪˈvaɪvəl
    revive | làm hồi sinh | rɪˈvaɪv
    revolution | cuộc cách mạng | ˌrevəˈluːʃən
    revolutionary | mang tính cách mạng | ˌrevəˈluːʃənri
    revolutionise | cách mạng hóa
    revolve | quay quanh | rɪˈvɒlv
    rhinoceros | con tê giác | raɪˈnɒsərəs
    rhyme | vần, ăn vần | raɪm
    rhythmic | nhịp nhàng | ˈrɪðmɪk
    rib | xương sườn | rɪb
    rider | người cưỡi, người đi xe | ˈraɪdəː
    ridge | sống núi | rɪdʒ
    righteousness | sự công chính | ˈraɪtʃəsnəs
    rightly | đúng đắn | ˈraɪtli
    rim | vành, mép | rɪm
    rip | xé rách | rɪp
    risky | rủi ro, mạo hiểm | ˈrɪski
    rite | nghi lễ | raɪt
    ritual | nghi thức | ˈrɪtʃuəl
    rival | đối thủ | ˈraɪvəl
    roam | đi lang thang | rəʊm
    roar | gầm, rống | rɔː
    rocky | nhiều đá | ˈrɒki
    roommate | bạn cùng phòng
    rosy | hồng hào, lạc quan | ˈrəʊzi
    route | tuyến đường | ruːt
    royalty | hoàng gia, tiền bản quyền | ˈrɔɪəlti
    rub | cọ xát, chà | rʌb
    rubble | gạch đá vụn | ˈrʌbəl
    rug | tấm thảm nhỏ | rʌɡ
    ruinous | tai hại | ˈruːɪnəs
    rural | thuộc nông thôn | ˈrʊərəl
    rusty | gỉ sét | ˈrʌsti
    sack | bao tải, sa thải | sæk
    sag | võng xuống | sæɡ
    sage | nhà hiền triết | seɪdʒ
    sail | đi thuyền | seɪl
    salary | tiền lương | ˈsæləri
    salesmanship | nghệ thuật bán hàng
    salesperson | nhân viên bán hàng
    saleswoman | nữ nhân viên bán hàng
    salon | tiệm làm tóc, phòng khách | ˈsælɒn
    salsa | nhạc salsa, nước sốt cay | ˈsælsə
    salty | mặn | ˈsɒlti
    sandstone | đá sa thạch | ˈsændˌstəʊn
    sanitary | vệ sinh | ˈsænɪtri
    sanitation | vệ sinh môi trường | ˌsænɪˈteɪʃən
    satisfactory | thỏa đáng | sætɪsˈfæktri
    savings | tiền tiết kiệm | ˈseɪvɪŋz
    scandal | vụ bê bối | ˈskændəl
    scar | vết sẹo | skɑː
    scarcely | hầu như không | ˈskeəsli
    scarlet | màu đỏ tươi | ˈskɑːlɪt
    scent | mùi hương | sent
    scheduled | theo lịch trình
    scheme | kế hoạch, âm mưu | skiːm
    scholasticism | triết học kinh viện
    schoolgirl | nữ sinh | ˈskuːlɡɜːl
    scientifically | một cách khoa học | ˌsaɪənˈtɪfɪkli
    scooter | xe tay ga, xe trượt | ˈskuːtə
    scramble | bò, tranh giành | skræmbl
    scribble | viết nguệch ngoạc | ˈskrɪbəl
    scrooge | người keo kiệt | skruːdʒ
    scuba | bình khí lặn | ˈskuːbə
    scythe | lưỡi hái | saɪð
    seal | hải cẩu, con dấu | siːl
    seasonal | theo mùa | ˈsiːzənəl
    secondary | thứ cấp, phụ | ˈsekəndrɪ
    secondly | thứ hai là | ˈsekəndli
    sector | lĩnh vực, khu vực
    seesaw | bập bênh | ˈsiːsɔː
    segment | đoạn, phân khúc | ˈseɡmənt
    seldom | hiếm khi | ˈseldəm
    selfless | vị tha
    seller | người bán | ˈselə
    semicolon | dấu chấm phẩy | ˌsemiˈkəʊlən
    seminar | hội thảo chuyên đề | ˈsemɪnɑː
    senator | thượng nghị sĩ | ˈsenətə
    sensible | hợp lý, khôn ngoan | ˈsensɪbəl
    sensitive | nhạy cảm | ˈsensɪtɪv
    separately | riêng biệt | ˈseprətli
    serene | thanh bình | səˈriːn
    serial | theo chuỗi | ˈsɪərɪəl
    servant | người hầu | ˈsɜːvənt
    setback | trở ngại, thất bại | ˈsetbæk
    shabby | tồi tàn, sờn cũ | ˈʃæbi
    shaken | bàng hoàng | ʃeɪkn
    shaky | run rẩy, không vững | ˈʃeɪki
    sharply | sắc, gắt, đột ngột | ˈʃɑːpli
    shatter | làm vỡ tan | ˈʃætə
    shed | nhà kho nhỏ | ʃed
    shield | cái khiên, tấm chắn | ʃiːld
    shipping | vận chuyển | ˈʃɪpɪŋ
    shipwreck | vụ đắm tàu | ˈʃɪprek
    shooting | sự bắn | ˈʃuːtɪŋ
    shopkeeper | chủ cửa hàng | ˈʃɒpkiːpə
    shoplift | ăn cắp ở cửa hàng | ˈʃɒplɪft
    shoplifter | kẻ trộm cửa hàng
    shoplifting | trộm cắp ở cửa hàng
    shortness | sự ngắn
    showbiz | giới showbiz | ˈʃəʊbɪz
    showcase | tủ trưng bày | ˈʃəʊˌkeɪs
    shrink | co lại | ʃrɪŋk
    shrug | nhún vai | ʃrʌɡ
    significantly | đáng kể | sɪɡˈnɪfɪkəntli
    signify | biểu thị, có nghĩa là | ˈsɪɡnɪfaɪ
    silverware | đồ bạc | ˈsɪlvəˌweə
    simplification | sự đơn giản hóa | ˌsɪmplɪfɪˈkeɪʃən
    sincere | chân thành | sɪnˈsɪə
    sincerity | sự chân thành | sɪnˈserɪti
    skateboard | ván trượt | ˈskeɪtbɔːd
    skateboarder | người chơi ván trượt
    sketch | phác thảo | sketʃ
    skilful | khéo léo | ˈskɪlfəl
    skilfully | một cách khéo léo
    skilled | lành nghề | skɪld
    skim | lướt qua, hớt váng | skɪm
    skip | nhảy, bỏ qua | skɪp
    skylark | chim sơn ca | ˈskaɪlɑːk
    skyward | hướng lên trời
    slam | đóng sầm | slæm
    slang | tiếng lóng
    slap | tát, vỗ | slæp
    slash | chém, rạch | slæʃ
    sliver | mảnh nhỏ | ˈslɪvə
    sloppy | cẩu thả, luộm thuộm | ˈslɒpi
    smash | đập vỡ | smæʃ
    smokestack | ống khói
    snap | bẻ gãy, tách | snæp
    sneak | lẻn, lén lút | sniːk
    sneer | cười nhạo | snɪə
    sniff | hít, ngửi | snɪf
    snore | tiếng ngáy, ngáy | snɔː
    snowball | quả cầu tuyết | ˈsnəʊbɔːl
    soak | ngâm | səʊk
    soaked | ướt sũng | səʊkt
    soaking | ướt sũng
    soar | bay vút lên | sɔː
    sob | nức nở | sɒb
    sociable | hòa đồng
    socialise | giao lưu
    softness | sự mềm mại | ˈsɒftnəs
    solar | thuộc mặt trời | ˈsəʊlə
    solidity | sự vững chắc | səˈlɪdɪti
    soliloquy | lời độc thoại | səˈlɪləkwi
    solo | một mình, đơn ca | ˈsəʊləʊ
    solvent | dung môi | ˈsɒlvənt
    somewhat | hơi, khá | ˈsʌmwɒt
    sonnet | bài thơ 14 câu
    soundtrack | nhạc phim
    southward | về phía nam | ˈsaʊθwəd
    soybean | đậu nành
    spa | khu spa | spɑː
    span | khoảng, bắc qua | spæn
    spare | dự phòng, để dành | speə
    sparerib | sườn heo | ˌspeəˈrɪb
    spark | tia lửa | spɑːk
    sparkling | lấp lánh, có ga | ˈspɑːklɪŋ
    sparrow | chim sẻ | ˈspærəʊ
    specialty | đặc sản, chuyên môn
    species | loài
    specifically | cụ thể là | spɪˈsɪfɪkli
    specify | chỉ rõ | ˈspesɪfaɪ
    spectacle | cảnh tượng | ˈspektəkl
    speeder | người chạy quá tốc độ
    spellbound | bị mê hoặc
    spin | quay | spɪn
    spite | sự cay cú | spaɪt
    splatter | bắn tung tóe
    spokesman | người phát ngôn nam
    spokeswoman | người phát ngôn nữ
    spray | phun, xịt | spreɪ
    spreadsheet | bảng tính | ˈspredʃiːt
    sprint | chạy nước rút | sprɪnt
    spur | thúc đẩy, cựa thúc ngựa | spɜː
    squad | đội, tổ | skwɒd
    squash | ép, bí ngòi | skwɒʃ
    squeeze | bóp, vắt | skwiːz
    stab | đâm | stæb
    stability | sự ổn định | stəˈbɪlɪti
    stack | chồng, đống | stæk
    stagger | loạng choạng | ˈstæɡə
    stain | vết bẩn | steɪn
    stake | cọc, tiền cược | steɪk
    stammer | nói lắp | ˈstæmə
    standby | dự phòng
    standstill | sự đình trệ | ˈstændˌstɪl
    stanza | khổ thơ | ˈstænzə
    startle | làm giật mình | stɑːtl
    starvation | nạn đói | stɑːˈveɪʃən
    starve | chết đói, đói | stɑːv
    starving | đói lả | ˈstɑːvɪŋ
    statesman | chính khách | ˈsteɪtsmən
    statewide | toàn bang | steɪtˈwaɪd
    statistics | thống kê | stəˈtɪstɪks
    steely | cứng như thép | ˈstiːli
    steer | lái | stɪə
    stepfather | bố dượng
    stepmother | mẹ kế | ˈstepmʌðə
    stereotype | khuôn mẫu định kiến | ˈsteriəˌtaɪp
    stern | nghiêm khắc | stɜːn
    stew | món hầm | stjuː
    stiff | cứng đơ | stɪf
    stimulant | chất kích thích | ˈstɪmjʊlənt
    stimulate | kích thích | ˈstɪmjʊleɪt
    stimulation | sự kích thích | stɪmjʊˈleɪʃən
    stingy | keo kiệt | ˈstɪndʒi
    stink | bốc mùi hôi | stɪŋk
    stitch | mũi khâu | stɪtʃ
    stock | hàng tồn, cổ phiếu | stɒk
    stockpile | kho dự trữ | ˈstɒkpaɪl
    stonework | công trình xây đá
    stool | ghế đẩu
    stopover | điểm dừng chân | ˈstɒpˌəʊvə
    stopwatch | đồng hồ bấm giờ
    straighten | làm thẳng | streɪtn
    straightforward | thẳng thắn, đơn giản | ˌstreɪtˈfɔːwəd
    strait | eo biển | streɪt
    strand | sợi, bãi cạn | strænd
    strangle | bóp cổ
    strictly | nghiêm ngặt | ˈstrɪktli
    stride | sải bước
    striking | nổi bật | ˈstraɪkɪŋ
    strive | nỗ lực | straɪv
    stroke | cú đánh, đột quỵ | strəʊk
    stubbornly | một cách bướng bỉnh
    stylist | nhà tạo mẫu | ˈstaɪlɪst
    subcontinent | tiểu lục địa | ˌsʌbˈkɒntɪnənt
    subculture | tiểu văn hóa
    subdivision | phần chia nhỏ
    subjunctive | thể giả định | səbˈdʒʌŋktɪv
    submit | nộp, phục tùng | səbˈmɪt
    subplot | tình tiết phụ | ˈsʌbplɒt
    subside | lắng xuống, rút bớt | sʌbˈsaɪd
    substance | chất, thực chất
    subtitle | phụ đề | ˈsʌbtaɪtəl
    subtle | tinh tế | sʌtl
    subtract | trừ đi
    suburb | vùng ngoại ô | ˈsʌbɜːb
    successive | liên tiếp | səkˈsesɪv
    suck | mút, hút
    sue | kiện
    suffering | nỗi đau khổ | ˈsʌfərɪŋ
    sufficiently | đầy đủ | səˈfɪʃəntli
    suitably | một cách phù hợp
    sulphur | lưu huỳnh
    sunbeam | tia nắng
    superb | tuyệt vời | suːˈpɜːb
    superintendent | giám đốc, người quản lý
    supernatural | siêu nhiên | ˌsuːpəˈnætʃərəl
    supervise | giám sát | ˈsuːpəvaɪz
    supervision | sự giám sát | ˌsuːpəˈvɪʒən
    supervisor | người giám sát | ˈsuːpəˌvaɪzə
    supplement | phần bổ sung | ˈsʌplɪmənt
    supplier | nhà cung cấp | səˈplaɪə
    suppress | đàn áp, kìm nén | səˈpres
    surge | sự dâng lên | sɜːdʒ
    surrender | đầu hàng | səˈrendə
    surroundings | môi trường xung quanh | səˈraʊndɪŋz
    surveillance | sự giám sát | səˈveɪləns
    suspend | đình chỉ, treo | səsˈpend
    suspicious | đáng ngờ | səˈspɪʃəs
    suspiciously | một cách nghi ngờ
    sustain | duy trì, chịu đựng | səˈsteɪn
    swan | thiên nga | swɒn
    sweep | quét | swiːp
    swift | nhanh nhẹn | swɪft
    swing | đu đưa, xích đu | swɪŋ
    syllable | âm tiết | ˈsɪləbəl
    symbolic | mang tính biểu tượng
    sympathetic | thông cảm | ˌsɪmpəˈθetɪk
    sympathise | thông cảm
    synonym | từ đồng nghĩa
    tablecloth | khăn trải bàn
    tabloid | báo lá cải | ˈtæblɔɪd
    tack | đinh ghim | tæk
    tackle | giải quyết, xử lý | ˈtækəl
    tactile | thuộc xúc giác | ˈtæktaɪl
    tag | thẻ, nhãn | tæɡ
    tail | cái đuôi | teɪl
    tame | thuần hóa, thuần | teɪm
    tan | rám nắng, màu nâu vàng | tæn
    tanned | rám nắng | tænd
    tatter | mảnh vải rách | ˈtætə
    tattoo | hình xăm | tæˈtuː
    taunt | lời chế nhạo | tɔːnt
    teaspoon | thìa cà phê | ˈtiːˌspuːn
    technical | kỹ thuật | ˈteknɪkəl
    technically | về mặt kỹ thuật | ˈteknɪˌkəli
    temperate | ôn hòa | ˈtempərət
    temporarily | tạm thời | ˈtemprɪli
    temptation | sự cám dỗ | ˌtemˈteɪʃən
    tender | mềm, dịu dàng | ˈtendəː
    tenderly | một cách dịu dàng | ˈtendəli
    tenderness | sự dịu dàng | ˈtendənɪs
    terrace | sân thượng, thềm | ˈterəs
    terrifying | kinh hoàng | ˈterɪfaɪɪŋ
    territory | lãnh thổ | ˈterɪtri
    testify | làm chứng | ˈtestɪfaɪ
    testimony | lời khai | ˈtestɪməni
    theme | chủ đề | θiːm
    theorist | nhà lý luận | ˈθɪərɪst
    therapist | nhà trị liệu | ˈθerəpɪst
    therapy | liệu pháp | ˈθerəpi
    thereafter | sau đó | ˌðeərˈɑːftə
    thermometer | nhiệt kế | θəˈmɒmɪtə
    thesis | luận văn | ˈθiːsɪs
    thickly | dày đặc | ˈθɪkli
    thickness | độ dày | ˈθɪknəs
    thigh | đùi | θaɪ
    thinker | nhà tư tưởng | ˈθɪŋkə
    thirdly | thứ ba là | ˈθɜːdli
    thoroughly | kỹ lưỡng, hoàn toàn | ˈθʌrəli
    thoughtful | chu đáo, trầm tư | ˈθɔːtfəl
    thoughtless | thiếu suy nghĩ | ˈθɔːtləs
    thread | sợi chỉ | θred
    threaten | đe dọa | θretn
    thrill | cảm giác phấn khích
    thrilled | phấn khích | θrɪld
    thrilling | hồi hộp, thú vị | ˈθrɪlɪŋ
    throat | cổ họng | θrəʊt
    tickle | cù, làm nhột | tɪkl
    tightrope | dây thăng bằng
    timeless | vượt thời gian
    timeliness | tính kịp thời | ˈtaɪmlinəs
    times | lần, nhân với | taɪmz
    timing | thời điểm, sự canh giờ | ˈtaɪmɪŋ
    tiptoe | nhón chân | ˈtɪpˌtəʊ
    tiredness | sự mệt mỏi
    tiresome | mệt mỏi, phiền phức | ˈtaɪəsəm
    toenail | móng chân | ˈtəʊˌneɪl
    toil | lao động vất vả | tɔɪl
    tolerant | khoan dung | ˈtɒlərənt
    tolerate | chịu đựng, dung thứ | ˈtɒləreɪt
    toll | phí cầu đường | təʊl
    tomb | ngôi mộ | tuːm
    ton | tấn | tɒn
    torch | đuốc, đèn pin | tɔːtʃ
    tortoiseshell | mai rùa | ˈtɔːtəˌʃel
    tough | cứng rắn, khó khăn | tʌf
    toxic | độc hại | ˈtɒksɪk
    trader | thương nhân | ˈtreɪdə
    trailer | xe moóc, đoạn giới thiệu | ˈtreɪlə
    trainee | thực tập sinh | treɪˈni
    trainer | huấn luyện viên | ˈtreɪnə
    trait | đặc điểm | treɪt
    traitor | kẻ phản bội | ˈtreɪtə
    tramp | người lang thang | træmp
    trample | giẫm đạp | ˈtræmpəl
    transcript | bản ghi chép | ˈtrænskrɪpt
    transfusion | sự truyền máu
    transient | nhất thời | ˈtrænziənt
    transistor | bóng bán dẫn
    transition | sự chuyển tiếp | trænˈzɪʃən
    transitive | ngoại động | ˈtrænzɪtɪv
    translation | bản dịch | trænzˈleɪʃən
    translator | người dịch | ˈtrænzleɪtə
    transmission | sự truyền | trænsˈmɪʃən
    transmit | truyền đi | trænsˈmɪt
    transparent | trong suốt | trænsˈpærənt
    traverse | đi ngang qua | trəˈvɜːs
    tray | khay | treɪ
    tread | bước, giẫm lên | tred
    treaty | hiệp ước | ˈtriːti
    trek | chuyến đi bộ dài | trek
    tremendously | cực kỳ
    tremor | sự rung chấn, run rẩy | ˈtremə
    trial | phiên tòa, thử nghiệm | traɪəl
    triangle | hình tam giác | ˈtraɪəŋɡəl
    tribe | bộ lạc | traɪb
    tricky | khó xử lý, xảo quyệt | ˈtrɪki
    trio | bộ ba | triəʊ
    trivial | tầm thường | ˈtrɪviəl
    trolley | xe đẩy
    troop | đội quân | truːp
    trophy | cúp, chiến lợi phẩm | ˈtrəʊfi
    tropic | vùng nhiệt đới | ˈtrɒpɪk
    troublesome | rắc rối | ˈtrʌbəlsəm
    trunk | thân cây, cốp xe | trʌŋk
    trusty | đáng tin cậy | ˈtrʌsti
    truthful | trung thực | truːθfl
    truthfulness | sự trung thực | ˈtruθfəlnəs
    tub | bồn, chậu
    tuberculosis | bệnh lao | tjuːˌbɜːkjʊˈləʊsɪs
    tug | kéo mạnh | tʌɡ
    tuition | học phí, sự giảng dạy | tjuːˈɪʃən
    tulip | hoa tulip | ˈtjuːlɪp
    tumour | khối u
    turbulent | hỗn loạn | ˈtɜːbjələnt
    tutor | gia sư | ˈtjuːtəː
    twinkle | lấp lánh | ˈtwɪŋkəl
    twisted | xoắn, méo mó | ˈtwɪstɪd
    typhoid | bệnh thương hàn | ˈtaɪfɔɪd
    tyranny | sự chuyên chế
    tyrant | bạo chúa | ˈtaɪrənt
    ultimate | cuối cùng, tối thượng | ˈʌltɪmət
    ultimately | cuối cùng | ˈʌltɪmɪtlɪ
    unacceptable | không thể chấp nhận | ˌʌnækˈseptəbl
    unashamedly | không xấu hổ | ˌʌnəˈʃeɪmɪdli
    unattractive | kém hấp dẫn
    unauthorised | trái phép
    unavailable | không có sẵn | ˌʌnəˈveɪləbəl
    unaware | không hay biết | ˌʌnəˈweə
    unbearable | không thể chịu nổi
    unbeatable | không thể đánh bại
    unchanged | không thay đổi | ʌnˈtʃeɪndʒd
    uncharacteristic | khác thường
    unclearly | không rõ ràng
    uncomfortably | một cách khó chịu
    uncommon | hiếm gặp | ʌnˈkɒmən
    unconcerned | thờ ơ
    unconscious | bất tỉnh, vô thức | ˌʌnˈkɒnʃəs
    underestimate | đánh giá thấp
    undergraduate | sinh viên đại học
    underground | dưới lòng đất | ˌʌndəˈɡraʊnd
    undersea | dưới đáy biển
    understandable | có thể hiểu được
    understanding | sự thấu hiểu | ʌndəˈstændɪŋ
    undertake | đảm nhận | ˌʌndəˈteɪk
    underwear | đồ lót | ˈʌndəweə
    undoubtedly | chắc chắn
    undreamed | không ngờ tới | ʌnˈdriːmd
    undressed | đã cởi đồ
    unease | sự bất an | ʌnˈiːz
    uneasily | một cách bất an
    unenthusiastic | thiếu nhiệt tình | ʌnenθjuːziˈæstɪk
    uneven | không bằng phẳng | ʌnˈivən
    unfamiliar | xa lạ | ˌʌnfəˈmɪliə
    unfashionable | lỗi mốt
    unforeseen | không lường trước | ˌʌnfɔːˈsiːn
    ungodly | vô đạo, quá sớm | ʌnˈɡɒdli
    unhappiness | nỗi buồn
    unhelpful | không hữu ích | ʌnˈhelpfəl
    unimaginable | không thể tưởng tượng | ˌʌnɪˈmædʒɪnəbəl
    unimaginably | không thể tưởng tượng nổi
    united | thống nhất, đoàn kết | juːˈnaɪtɪd
    universal | phổ quát | ˌjuːnɪˈvɜːsl
    unjustly | một cách bất công | ʌnˈdʒʌstli
    unkind | không tử tế | ʌnˈkaɪnd
    unlimited | không giới hạn | ʌnˈlɪmɪtɪd
    unload | dỡ hàng | ʌnˈləʊd
    unlock | mở khóa | ʌnˈlɒk
    unmistakable | rõ ràng, không thể nhầm
    unmistakably | rõ ràng | ˌʌnmɪsˈteɪkəbli
    unnatural | không tự nhiên | ʌnˈnætʃrəl
    unofficial | không chính thức | ʌnəˈfɪʃəl
    unpopular | không được ưa chuộng
    unrealistic | phi thực tế
    unreasonable | vô lý | ʌnˈriːznəbl
    unreliable | không đáng tin cậy | ˌʌnrɪˈlaɪəbl
    unrest | tình trạng bất ổn | ʌnˈrest
    unsafe | không an toàn | ʌnˈseɪf
    unsatisfactory | không đạt yêu cầu | ˌʌnsætɪsˈfæktri
    unselfish | không ích kỷ
    unstoppable | không thể ngăn cản | ʌnˈstɔpəbəl
    unsuccessful | không thành công | ˌʌnsəkˈsesfl
    unsuitable | không phù hợp | ʌnˈsuːtəbəl
    unsure | không chắc chắn
    untalented | không có tài
    unthinkably | không thể nghĩ tới
    untie | cởi trói, tháo | ʌnˈtaɪ
    unto | đến, cho | ˈʌntʊ
    untreated | chưa được xử lý
    untrimmed | chưa được cắt tỉa
    unusualness | sự khác thường
    unwilling | không sẵn lòng | ʌnˈwɪlɪŋ
    unwise | thiếu khôn ngoan | ʌnˈwaɪz
    unworldly | thoát tục, ngây thơ
    upbringing | sự nuôi dạy | ˈʌpˌbrɪŋɪŋ
    upgrade | nâng cấp | ˈʌpɡreɪd
    upright | thẳng đứng, ngay thẳng | ˈʌpraɪt
    urban | thuộc đô thị | ˈɜːbən
    urgently | khẩn cấp
    user | người dùng | ˈjuːzə
    usher | dẫn đường, mở ra | ˈʌʃə
    utilise | tận dụng, sử dụng | ˈjuːtɪlaɪz
    utility | tiện ích | juːˈtɪlɪti
    utter | thốt ra, hoàn toàn | ˈʌtə
    utterly | hoàn toàn | ˈʌtəli
    vacant | trống, bỏ trống | ˈveɪkənt
    vaccine | vắc-xin
    valentine | thiệp Valentine | ˈvæləntaɪn
    valid | hợp lệ
    vanish | biến mất | ˈvænɪʃ
    vanity | sự phù phiếm | ˈvænɪti
    variation | sự biến đổi | ˌveərɪˈeɪʃn
    varied | đa dạng | ˈveərid
    venture | liều lĩnh, dự án kinh doanh | ˈventʃə
    venue | địa điểm tổ chức | ˈvenjuː
    verbal | bằng lời nói | ˈvɜːbəl
    verbally | bằng lời nói
    verse | câu thơ | vɜːs
    version | phiên bản | vɜːʒn
    versus | đối đầu với | ˈvɜːsəs
    veteran | cựu chiến binh
    vibrate | rung | vaɪˈbreɪt
    vibration | sự rung động
    viewer | người xem | ˈvjuːə
    vigorously | mạnh mẽ | ˈvɪɡərəsli
    vigour | sức sống, sinh lực | ˈvɪɡə
    villa | biệt thự
    villager | dân làng | ˈvɪlɪdʒə
    vinegar | giấm | ˈvɪnəɡəː
    violate | vi phạm | ˈvaɪəˌleɪt
    virtually | hầu như | ˈvɜːtʃʊəli
    virtue | đức tính tốt | ˈvɜːtʃuː
    visibly | rõ ràng | ˈvɪzəbli
    vital | thiết yếu | ˈvaɪtəl
    vitamin | vitamin | ˈvɪtəmɪn
    vocalist | ca sĩ chính
    voter | cử tri | ˈvəʊtə
    vow | lời thề | vaʊ
    wage | tiền công | weɪdʒ
    waist | vòng eo | weɪst
    waistcoat | áo gi-lê
    walkabout | chuyến đi lang thang
    walker | người đi bộ | ˈwɔːkə
    wallboard | tấm ván tường
    walnut | quả óc chó | ˈwɔːlnʌt
    warship | tàu chiến | ˈwɔːˌʃɪp
    wartime | thời chiến | ˈwɔːtaɪm
    wasp | ong bắp cày | wɒsp
    waterproof | chống nước | ˈwɔːtəˌpruːf
    weaken | làm yếu đi
    weakly | yếu ớt | ˈwiːkli
    wealthy | giàu có | ˈwelθi
    wearisome | mệt mỏi, buồn tẻ | ˈwɪərisəm
    weary | mệt mỏi | ˈwɪəri
    weave | dệt | wiːv
    wed | kết hôn | wed
    weed | cỏ dại | wiːd
    welfare | phúc lợi | ˈwelˌfeə
    western | thuộc phương tây | ˈwestən
    wheat | lúa mì | wiːt
    whereas | trong khi đó | weərˈæz
    whip | roi, quất | wɪp
    whisky | rượu whisky | ˈwɪski
    widen | mở rộng | waɪdn
    widow | góa phụ | ˈwɪdəʊ
    width | chiều rộng | wɪtθ
    wilderness | vùng hoang dã | ˈwɪldənəs
    willing | sẵn lòng | ˈwɪlɪŋ
    willingly | một cách sẵn lòng | ˈwɪlɪŋli
    winding | quanh co | ˈwɪndɪŋ
    windshield | kính chắn gió | wɪnˈʃiːld
    wink | nháy mắt | wɪŋk
    wipe | lau chùi | waɪp
    wit | sự hóm hỉnh, trí thông minh
    withdraw | rút lui, rút ra | wɪðˈdrɔː
    withdrawal | sự rút lui | wɪðˈdrɔːl
    witty | hóm hỉnh | ˈwɪti
    wolf | chó sói | wʊlf
    wondrous | kỳ diệu | ˈwʌndrəs
    woodcarving | nghề chạm gỗ
    wordlessly | không nói lời nào
    workaholic | người nghiện công việc
    workbench | bàn làm việc
    workman | thợ, công nhân | ˈwɜːkmən
    worktable | bàn làm việc
    worldly | trần tục | ˈwɜːldli
    worldview | thế giới quan
    worm | con sâu, giun | wɜːm
    wornout | cũ nát, kiệt sức
    worrying | đáng lo ngại | ˈwʌriɪŋ
    worsen | trở nên tồi tệ hơn | wɜːsn
    worship | sự thờ phượng | ˈwɜːʃɪp
    worthless | vô giá trị | ˈwɜːθləs
    wreck | xác tàu, phá hủy
    wrongly | sai, nhầm | ˈrɒŋli
    yacht | du thuyền | jɒt
    yawn | ngáp | jɔːn
    yearn | khao khát | jɜːn
    yield | mang lại, nhường | jiːld
    youthful | trẻ trung | ˈjuːθfəl
    yummy | ngon tuyệt | ˈjʌmi
    zebra | ngựa vằn
    zip | khóa kéo | zɪp
    zoom | phóng to, vút nhanh | zuːm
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
    abound | có rất nhiều | əˈbaʊnd
    accustomed | quen với | əˈkʌstəmd
    acidic | có tính axit | əˈsɪdɪk
    acoustic | thuộc âm thanh | əˈkuːstɪk
    acoustically | về mặt âm thanh
    acoustics | âm học | əˈkuːstɪks
    acre | mẫu Anh | ˈeɪkə
    acutely | cực kỳ | əˈkjuːtli
    adjoin | tiếp giáp | əˈdʒɔɪn
    adjoining | liền kề | əˈdʒɔɪnɪŋ
    adjustable | có thể điều chỉnh | əˈdʒʌstəbəl
    adrenaline | adrenaline | əˈdrenəlɪn
    advantageous | có lợi | ˌædvənˈteɪdʒəs
    adversary | đối thủ | ˈædvəseri
    advisory | tư vấn | ədˈvaɪzəri
    aesthetic | thẩm mỹ | iːsˈθetɪk
    aesthetically | về mặt thẩm mỹ
    agonize | day dứt, đau khổ | ˈæɡɪnaɪz
    agreeable | dễ chịu | əˈɡriːəbəl
    aimless | vô định, không mục đích | ˈeɪmləs
    aimlessly | một cách vô định | ˈeɪmləsli
    alienate | làm xa lánh | ˈeɪliəneɪt
    align | căn chỉnh, sắp thẳng hàng | əˈlaɪn
    alignment | sự căn chỉnh | əˈlaɪnmənt
    allege | cáo buộc | əˈledʒ
    alleviate | làm giảm bớt | əˈlivieɪt
    altruism | lòng vị tha | ˈæltruɪzəm
    altruistic | vị tha | ˌæltruˈɪstɪk
    amateur | người nghiệp dư | ˈæmətə
    amid | giữa | əˈmɪd
    amplification | sự khuếch đại
    amply | dư dả | ˈæmpli
    anchored | được neo
    animatedly | một cách sôi nổi | ˈænɪˌmeɪtɪdli
    anthropologist | nhà nhân loại học
    anthropology | nhân loại học | ˌænθrəˈpɒlədʒi
    anticlimactic | gây hụt hẫng
    antics | trò hề | ˈæntɪks
    antiquated | lỗi thời | ˈæntɪˌkweɪtɪd
    antiquity | thời cổ đại | ænˈtɪkwɪti
    appal | làm kinh hoàng
    appalling | kinh khủng | əˈpɔːlɪŋ
    appallingly | một cách kinh khủng
    appliance | thiết bị gia dụng | əˈplaɪəns
    apprehensive | lo sợ | ˌæprɪˈhensɪv
    apprentice | người học việc | əˈprentɪs
    apprenticeship | thời gian học việc | əˈprentɪsʃɪp
    apt | dễ, có khuynh hướng | æpt
    aqua | xanh nước biển | ˈækwə
    aquarium | bể cá
    artistically | một cách nghệ thuật | ɑːˈtɪstɪkli
    astray | lạc đường
    atmospheric | có không khí đặc trưng | ˌætməsˈferɪk
    avid | say mê, khao khát | ˈævɪd
    baldly | một cách thẳng thừng
    batter | đập liên hồi | ˈbætə
    battered | tơi tả, méo mó | ˈbætəd
    bearded | có râu | ˈbɪədɪd
    beforehand | từ trước | bɪˈfɔːhænd
    beguiling | quyến rũ
    beguilingly | một cách quyến rũ
    believably | một cách đáng tin
    benign | lành tính | bɪˈnaɪn
    benignly | một cách hiền hòa
    bequeath | để lại (thừa kế) | bɪˈkwiːθ
    billiards | bi-a | ˈbɪlɪədz
    blankness | sự trống rỗng
    bliss | niềm hạnh phúc | blɪs
    blister | vết phồng rộp | ˈblɪstə
    blithely | một cách vô tư | ˈblaɪðli
    blockbuster | phim bom tấn | ˈblɒkˌbʌstə
    bouquet | bó hoa | buːˈkeɪ
    brainwash | tẩy não | ˈbreɪnwɒʃ
    brainwashing | sự tẩy não
    bribe | hối lộ | braɪb
    bribery | sự hối lộ | ˈbraɪbəri
    bubbly | sủi bọt, sôi nổi | ˈbʌbli
    buffer | đệm, giảm sốc | ˈbʌfə
    buffoon | thằng hề | bəˈfuːn
    bulk | khối lượng lớn
    bulky | cồng kềnh | ˈbʌlki
    bureaucratic | quan liêu | ˌbjʊərəˈkrætɪk
    bureaucratically | một cách quan liêu
    buzzer | còi báo, chuông ré | ˈbʌzə
    bypass | đi vòng, bỏ qua | ˈbaɪpɑːs
    calorie | calo | ˈkæləri
    candid | thẳng thắn | ˈkændɪd
    candidly | một cách thẳng thắn | ˈkændɪdli
    canoe | xuồng | kəˈnuː
    carpenter | thợ mộc | ˈkɑːpəntə
    carpentry | nghề mộc | ˈkɑːpɪntri
    carrier | người vận chuyển, hãng vận tải | ˈkæriə
    cavity | khoang, hốc
    ceaseless | không ngừng | ˈsiːsləs
    ceaselessly | không ngừng
    cessation | sự chấm dứt
    chaotically | một cách hỗn loạn
    characterisation | sự xây dựng nhân vật
    charter | thuê chuyến | ˈtʃɑːtə
    chauffer | tài xế riêng | ˈtʃɔːfə
    chill | thư giãn, làm lạnh | tʃɪl
    chilly | lạnh lẽo | ˈtʃɪli
    chisel | đục, chạm khắc | ˈtʃɪzəl
    chiselled | sắc nét
    churn | khuấy mạnh | tʃɜːn
    circulation | sự lưu thông | ˌsɜːkjʊˈleɪʃən
    citation | trích dẫn | ˌsaɪˈteɪʃn
    cite | trích dẫn | saɪt
    clammy | ẩm lạnh, nhớp nháp | ˈklæmi
    clan | gia tộc, thị tộc | klæn
    classy | sang trọng | ˈklɑːsi
    claustrophobia | chứng sợ không gian hẹp | ˌklɒstrəˈfəʊbiə
    claustrophobic | sợ không gian hẹp
    cleanly | sạch sẽ | ˈkliːnli
    clench | nghiến chặt, nắm chặt | klentʃ
    cleverness | sự khéo léo, thông minh | ˈklevənəs
    climactic | cao trào, tột đỉnh
    climax | cao trào | ˈklaɪmæks
    clinical | thuộc lâm sàng | ˈklɪnɪkəl
    cloak | áo choàng | kləʊk
    closeness | sự gần gũi | ˈkləʊsnəs
    clutch | nắm chặt | klʌtʃ
    clutter | sự bừa bộn | ˈklʌtə
    collaboration | sự cộng tác | kəˌlæbəˈreɪʃən
    collaborative | mang tính hợp tác | kəˈlæbərətɪv
    collaborator | người cộng tác | kəˈlæbəreɪtə
    commend | khen ngợi | kəˈmend
    commendation | lời khen ngợi | ˌkɒmənˈdeɪʃən
    commercially | về mặt thương mại
    compel | buộc phải, thúc ép | kəmˈpel
    complementary | bổ sung | ˌkɒmplɪˈmentri
    compliance | sự tuân thủ | kəmˈplaɪəns
    compliant | tuân thủ, dễ bảo | kəmˈplʌɪənt
    compliantly | một cách tuân thủ
    complimentary | miễn phí, khen ngợi | ˌkɒmplɪˈmentri
    comply | tuân thủ | kəmˈplaɪ
    comprise | bao gồm | kəmˈpraɪz
    compromised | bị tổn hại
    compulsion | sự ép buộc | kəmˈpʌlʃən
    con | lừa đảo | kɒn
    concerto | bản concerto
    concur | đồng ý | kənˈkɜː
    conditional | có điều kiện | kənˈdɪʃənəl
    conditionally | có điều kiện | kənˈdɪʃənəli
    confide | tâm sự | kənˈfaɪd
    confinement | sự giam giữ | kənˈfaɪnmənt
    conform | tuân theo | kənˈfɔːm
    conformity | sự tuân thủ | kənˈfɔːmɪti
    congregate | tụ họp | ˈkɒŋɡrəɡeɪt
    conjure | triệu hồi, gợi lên | ˈkʌndʒə
    connoisseur | người sành sỏi | ˌkɒnəˈsɜː
    conscientiously | một cách tận tâm
    conservatory | nhà kính | kənˈsɜːvətri
    conserve | bảo tồn | ˈkɒnsɜːv
    constraint | sự ràng buộc | kənˈstreɪnt
    consultancy | dịch vụ tư vấn | kənˈsʌltənsi
    consultation | sự tham vấn | ˌkɒnsəlˈteɪʃən
    contested | bị tranh cãi
    contextual | thuộc ngữ cảnh
    contextually | theo ngữ cảnh
    continuity | tính liên tục | ˌkɒntɪˈnjuːɪti
    contractor | nhà thầu | ˈkɒnˌtræktə
    convict | kết án | ˈkɒnvɪkt
    conviction | sự kết án, niềm tin | kənˈvɪkʃən
    convoluted | phức tạp, rắc rối | ˌkɒnvəˈluːtɪd
    corps | quân đoàn, đoàn
    coupled | được kết hợp | ˈkʌpəld
    coverage | phạm vi bao phủ, đưa tin | ˈkʌvrɪdʒ
    crave | thèm khát | kreɪv
    craving | cơn thèm | ˈkreɪvɪŋ
    creamy | béo mịn | ˈkriːmi
    credential | chứng chỉ | krɪˈdenʃəl
    credible | đáng tin | ˈkredəbl
    credibly | một cách đáng tin | ˈkredɪbli
    criteria | tiêu chí | kraɪˈtɪəriə
    crude | thô, thô thiển
    crudely | một cách thô thiển | ˈkruːdli
    crumb | mẩu vụn | krʌm
    crumble | vỡ vụn, sụp đổ | ˈkrʌmbəl
    customary | theo thông lệ | ˈkʌstəmri
    cynic | người hoài nghi | ˈsɪnɪk
    cynical | hoài nghi | ˈsɪnɪkəl
    cynically | một cách hoài nghi | ˈsɪnɪkli
    cynicism | thói hoài nghi | ˈsɪnɪˌsɪzəm
    damply | ẩm ướt | ˈdæmpli
    darkroom | phòng tối rửa ảnh
    daunt | làm nản lòng | dɔːnt
    daunting | gây nản lòng | ˈdɔːntɪŋ
    daydream | giấc mơ ban ngày
    debut | lần ra mắt đầu tiên | ˈdebjuː
    deceit | sự lừa dối | dɪˈsiːt
    degradation | sự suy thoái | ˌdeɡrəˈdeɪʃən
    degrade | làm suy giảm, hạ thấp | dɪˈɡreɪd
    degrading | hạ thấp phẩm giá | dɪˈɡreɪdɪŋ
    demise | sự sụp đổ, cái chết | dɪˈmaɪz
    demo | bản demo | ˈdeməʊ
    demographic | thuộc nhân khẩu học | ˌdeməˈɡræfɪk
    demographically | về mặt nhân khẩu học | deməˈɡræfɪkli
    demography | nhân khẩu học | dɪˈmɒɡrəfi
    demolition | sự phá dỡ | ˌdeməˈlɪʃən
    depict | miêu tả | dɪˈpɪkt
    depiction | sự miêu tả | dɪˈpɪkʃən
    deprivation | sự thiếu thốn | ˌdeprɪˈveɪʃən
    descent | sự đi xuống | dɪˈsent
    desertion | sự bỏ rơi, đào ngũ | dɪˈzɜːʃən
    detest | ghét cay ghét đắng | dɪˈtest
    detestable | đáng ghét | dɪˈtestəbl
    detriment | sự thiệt hại | ˈdetrɪmənt
    detrimental | có hại | ˌdetrɪˈmentəl
    detrimentally | một cách có hại
    detritus | mảnh vụn | dɪˈtraɪtəs
    devotee | người hâm mộ | ˌdevəˈtiː
    digitalisation | sự số hóa
    digitalise | số hóa
    discard | vứt bỏ | dɪsˈkɑːd
    discourse | bài diễn thuyết | ˈdɪskɔːs
    disdain | sự khinh miệt | dɪsˈdeɪn
    disillusionment | sự vỡ mộng | ˌdɪsɪˈluːʒənmənt
    dislodge | làm bật ra | dɪsˈlɒdʒ
    dismal | ảm đạm | ˈdɪzməl
    dismally | một cách ảm đạm | ˈdɪzməli
    dismay | làm hoảng hốt, nản lòng | dɪsˈmeɪ
    dispensary | phòng phát thuốc | dɪsˈpensəri
    dispense | phân phát | dɪˈspens
    disquieting | đáng lo ngại
    dissect | mổ xẻ | dɪˈsekt
    dissection | sự mổ xẻ | dɪˈsekʃən
    dither | do dự | ˈdɪðə
    diverge | rẽ nhánh, khác biệt | daɪˈvɜːdʒ
    divergence | sự khác biệt, phân kỳ | daɪˈvɜːdʒəns
    divergent | khác biệt, phân kỳ | daɪˈvɜːdʒənt
    diversity | sự đa dạng | daɪˈvɜːsɪti
    docile | ngoan ngoãn | ˈdəʊsaɪl
    docilely | một cách ngoan ngoãn
    domestically | trong nước
    domesticate | thuần hóa | dəˈmestɪkeɪt
    domestication | sự thuần hóa
    dominant | chiếm ưu thế | ˈdɒmɪnənt
    dominantly | một cách áp đảo
    domination | sự thống trị | ˌdɒməˈneɪʃən
    dramatist | nhà viết kịch | ˈdræmətɪst
    drawback | nhược điểm | ˈdrɔːˌbæk
    durable | bền | ˈdjʊərəbəl
    duration | khoảng thời gian | dʒʊˈreɪʃən
    dutiful | biết vâng lời, có trách nhiệm
    dutifully | một cách chu đáo
    dynamically | một cách năng động
    eccentric | lập dị | ɪkˈsentrɪk
    eccentrically | một cách lập dị
    eclectic | chiết trung, đa dạng | ekˈlektɪk
    eclectically | một cách chiết trung
    ecstatically | một cách ngây ngất
    effortless | dễ dàng | ˈefətlɪs
    ego | cái tôi | ˈiːɡəʊ
    elaboration | sự trình bày chi tiết
    elastic | dây chun | ɪˈlɑːstɪk
    elevate | nâng lên | ˈeləveɪt
    elevation | độ cao | ˌelɪˈveɪʃn
    elitist | người theo chủ nghĩa tinh hoa | ɪˈliːtɪst
    elongate | kéo dài ra | ɪˈlɒŋɡeɪt
    elude | trốn tránh
    elusive | khó nắm bắt | ɪˈluːsɪv
    embark | lên tàu, bắt đầu | ɪmˈbɑːk
    endorsement | sự chứng thực, sự tán thành | ɪnˈdɔːrsmənt
    engross | cuốn hút | ɪnˈɡrəʊs
    engrossing | cuốn hút | enˈɡrəʊsɪŋ
    enormously | vô cùng | ɪˈnɔːməsli
    enterprising | năng nổ, táo bạo
    enviable | đáng ghen tị | ˈenviəbl
    envisage | hình dung | ɪnˈvɪzɪdʒ
    estimation | sự ước lượng | ˌestɪˈmeɪʃən
    ethical | có đạo đức | ˈeθɪkəl
    ethically | về mặt đạo đức | ˈeθɪkəli
    evoke | gợi lên | ɪˈvəʊk
    ewe | cừu cái | juː
    exert | dùng sức, tác động | ɪɡˈzɜːt
    exhibitionist | người thích phô trương | eksɪˈbɪʃənɪst
    exhilarate | làm phấn khích | ɪɡˈzɪləreɪt
    exhilarating | đầy phấn khích
    exhilaration | sự phấn khích
    exodus | cuộc di cư hàng loạt | ˈeksədəs
    exotically | một cách kỳ lạ
    expedite | xúc tiến | ˈekspəˌdaɪt
    expire | hết hạn | ɪkˈspaɪə
    explanatory | để giải thích | ɪkˈsplænətri
    exploitation | sự khai thác, bóc lột | ˌeksplɔɪˈteɪʃn
    explosively | một cách bùng nổ
    exterior | bên ngoài | ɪkˈstɪərɪə
    extortion | sự tống tiền | ɪkˈstɔːʃən
    extravagance | sự xa hoa | ɪkˈstrævəɡəns
    exuberance | sự tràn đầy sức sống | ɪɡˈzjuːbərəns
    exuberant | tràn đầy sức sống | ɪɡˈzuːbərənt
    exuberantly | một cách hồ hởi | ɪɡzˈuːbərəntli
    fabulously | một cách tuyệt vời
    facial | thuộc khuôn mặt | ˈfeɪʃəl
    facilitation | sự tạo điều kiện | fəˌsɪlɪˈteɪʃən
    faction | phe phái | ˈfækʃən
    fanatic | kẻ cuồng tín
    fanatically | một cách cuồng nhiệt
    fanciful | kỳ quái, huyền ảo | ˈfænsɪfl
    farce | trò hề | fɑːs
    fatality | ca tử vong | fəˈtælətɪ
    fatigue | sự mệt mỏi | fəˈtiːɡ
    favourably | một cách thuận lợi
    ferocious | hung dữ | fəˈrəʊʃəs
    ferociously | một cách hung dữ
    fiddle | nghịch, táy máy | fɪdl
    fiddler | người chơi vĩ cầm | ˈfɪdələ
    fiddly | rắc rối, tỉ mỉ | ˈfɪdli
    fiend | quỷ dữ
    fiendish | quỷ quái, độc ác | ˈfiːndɪʃ
    fiendishly | cực kỳ | ˈfiːndɪʃli
    fiercely | một cách dữ dội | ˈfɪəsli
    firewall | tường lửa | ˈfaɪəwɔəl
    fissure | vết nứt | ˈfɪʃə
    fixture | vật cố định | ˈfɪkstʃə
    flashback | cảnh hồi tưởng | ˈflæʃbæk
    flask | bình, chai | flɑːsk
    flatter | tâng bốc, nịnh | ˈflætə
    flattery | lời nịnh hót | ˈflætəri
    flick | búng, gạt nhẹ | flɪk
    flicker | ánh sáng nhấp nháy | ˈflɪkə
    flourish | nét hoa mỹ | ˈflʌrɪʃ
    folktale | truyện dân gian | ˈfoʊkteɪl
    forensic | thuộc pháp y | fəˈrenzɪk
    forfeit | đánh mất, bị tước | ˈfɔːfɪt
    formality | thủ tục, nghi thức | fɔːrˈmælɪti
    formulate | xây dựng, trình bày | ˈfɔːmjʊleɪt
    fossil | hóa thạch | fɒsl
    fraction | phân số, phần nhỏ | ˈfrækʃən
    fragmentation | sự phân mảnh | ˌfræɡmənˈteɪʃən
    frostily | một cách lạnh nhạt | ˈfrɒstɪli
    frosty | giá lạnh | ˈfrɒsti
    fuse | hợp nhất, nung chảy | fjuːz
    fusion | sự hợp nhất | ˈfjuːʒən
    gadget | thiết bị nhỏ | ɡædʒɪt
    gamely | một cách can đảm
    gape | há hốc miệng nhìn | ɡeɪp
    gem | đá quý
    genome | bộ gen | ˈdʒiːnəʊm
    geological | thuộc địa chất | ˌdʒiːəˈlɒdʒɪkəl
    geologically | về mặt địa chất
    ghostly | như ma
    gig | buổi biểu diễn | ɡɪɡ
    glean | thu thập | ɡliːn
    glum | ủ rũ | ɡlʌm
    glumly | một cách ủ rũ | ˈɡlʌmli
    gnaw | gặm | nɔː
    goose | con ngỗng | ɡuːs
    gourmet | người sành ăn | ˈɡʊəmeɪ
    graft | ghép (cây) | ɡrɑːft
    grapefruit | bưởi chùm | ˈɡreɪpfruːt
    grounds | khuôn viên
    gruelling | kiệt sức, gian khổ | ˈɡrʊəlɪŋ
    gruesome | ghê rợn | ˈɡruːsəm
    gruesomely | một cách ghê rợn
    grumble | càu nhàu
    gush | phun trào | ɡʌʃ
    gushing | tuôn trào | ˈɡʌʃɪŋ
    gushingly | một cách tràn trề
    gusto | sự hứng khởi | ˈɡʌstəʊ
    gutsy | gan dạ | ˈɡʌtsi
    gypsy | người du mục | ˈdʒɪpsi
    hack | chặt, tấn công máy tính | hæk
    haggle | mặc cả | ˈhæɡəl
    harass | quấy rối | həˈræs
    harassment | sự quấy rối
    headstrong | cứng đầu
    hedgehog | con nhím
    heifer | bò cái tơ | ˈhefə
    heighten | nâng cao, tăng thêm | ˈhaɪtən
    hence | do đó | hens
    heroine | nữ anh hùng | ˈherəʊɪn
    hibernate | ngủ đông | ˈhaɪbəˌneɪt
    hibernation | sự ngủ đông | ˌhaɪbəːˈneɪʃən
    homely | giản dị, ấm cúng | ˈhəʊmli
    honk | bóp còi | hɒŋk
    hostess | nữ chủ nhà | ˈhəʊstəs
    hostile | thù địch | ˈhɒstaɪl
    hostility | sự thù địch | hɒsˈtɪlɪti
    hypocrisy | thói đạo đức giả | hɪˈpɒkrəsi
    hypocrite | kẻ đạo đức giả | ˈhɪpəkrɪt
    hypocritical | đạo đức giả | hɪpəˈkrɪtɪkəl
    hypocritically | một cách đạo đức giả
    immensely | vô cùng | ɪˈmensli
    immortalize | làm bất tử | ɪˈmɔːtəˌlaɪz
    imp | tiểu quỷ | ɪmp
    impede | cản trở | ɪmˈpiːd
    impediment | trở ngại | ɪmˈpedɪmənt
    impersonal | khách quan, vô cảm
    impersonally | một cách khách quan
    impersonate | mạo danh | ɪmˈpɜːsəneɪt
    impersonation | sự mạo danh
    impersonator | người mạo danh
    impervious | không thấm qua | ɪmˈpɜːviəs
    impish | tinh nghịch | ˈɪmpɪʃ
    impishly | một cách tinh nghịch
    implicate | liên lụy | ˈɪmplɪkeɪt
    impoverished | nghèo khổ | ɪmˈpɒvrɪʃt
    incision | vết rạch | ɪnˈsɪʒən
    incisor | răng cửa | ɪnˈsaɪzə
    inclusion | sự bao gồm | ɪnˈkluːʒən
    inclusive | bao gồm tất cả | ɪnˈkluːsɪv
    inclusively | một cách bao gồm | ɪnˈkluːsɪvli
    indefinite | vô thời hạn, không rõ | ɪnˈdefɪnɪt
    indefinitely | vô thời hạn | ɪnˈdefɪnɪtli
    individuality | cá tính | ˌɪndɪvɪdʒuˈælɪti
    induct | kết nạp | ɪnˈdʌkt
    induction | sự kết nạp, cảm ứng | ɪnˈdʌkʃən
    inexcusable | không thể tha thứ
    inexcusably | một cách không thể tha thứ
    inexhaustible | vô tận | ɪnɪɡˈzɔːstɪbl
    inexplicable | không thể giải thích | ˌɪnɪkˈsplɪkəbl
    inexplicably | một cách khó hiểu
    ingenuity | sự khéo léo | ˌɪndʒəˈnuːəti
    inherently | vốn dĩ
    inheritance | tài sản thừa kế | ɪnˈherɪtəns
    injustice | sự bất công
    innovate | đổi mới | ˈɪnəveɪt
    insecure | bất an, không an toàn | ɪnsəˈkjʊə
    insecurely | một cách bất an
    insensitive | vô cảm
    insensitively | một cách vô cảm
    insightful | sâu sắc | ɪnˈsaɪtfl
    insightfully | một cách sâu sắc
    instinctive | theo bản năng | ɪnˈstɪŋktɪv
    instinctively | theo bản năng | ɪnˈstɪŋktɪvli
    insubordinate | không phục tùng
    insubordinately | một cách không phục tùng
    insubordination | sự không phục tùng | ˌɪnsəˌbɔːrdɪˈneɪʃən
    integral | thiết yếu | ˈɪntɪɡrl
    intellect | trí tuệ | ˈɪntəlekt
    interject | xen vào | ɪntəˈdʒekt
    interjection | thán từ | ɪntəˈdʒekʃən
    intuit | cảm nhận bằng trực giác | ɪnˈtjuːɪt
    intuition | trực giác | ˌɪntjuːˈɪʃən
    intuitively | bằng trực giác
    invoice | hóa đơn | ˈɪnˌvɔɪs
    irate | giận dữ | aɪˈreɪt
    irately | một cách giận dữ
    irony | sự mỉa mai, trớ trêu | ˈaɪərəni
    isolate | cô lập | ˈaɪsəleɪt
    isolated | bị cô lập | ˈaɪsəleɪtɪd
    itinerary | lịch trình | aɪˈtɪnəri
    jersey | áo len | ˈdʒɜːzi
    jurisdiction | quyền tài phán | dʒʊərɪsˈdɪkʃən
    justly | một cách công bằng | ˈdʒʌstli
    juvenile | thanh thiếu niên | ˈdʒuːvənaɪl
    knowledgeable | hiểu biết rộng | ˈnɒlɪdʒəbəl
    lacklustre | mờ nhạt
    lapse | sự sơ suất | læps
    latent | tiềm ẩn | ˈleɪtənt
    lavatory | nhà vệ sinh | ˈlævətri
    legacy | di sản | ˈleɡəsi
    lethargic | uể oải | lɪˈθɑːdʒɪk
    lethargically | một cách uể oải
    lethargy | sự uể oải | ˈleθədʒɪ
    liaison | sự liên lạc | laɪˈeɪˌzɒn
    likelihood | khả năng xảy ra | ˈlaɪklihʊd
    limitless | vô hạn
    linear | tuyến tính | ˈlɪniə
    linearly | một cách tuyến tính
    loom | hiện lên lờ mờ | luːm
    ludicrous | lố bịch | ˈluːdɪkrəs
    ludicrously | một cách lố bịch | ˈluːdɪkrəsli
    macabre | rùng rợn | ˌməˈkɑːbrə
    magnetic | có từ tính | mæɡˈnetɪk
    magnetically | bằng từ tính
    magnetism | từ tính | ˈmæɡnəˌtɪzəm
    malfunction | trục trặc | ˌmælˈfʌŋkʃən
    manicure | làm móng tay
    manipulation | sự thao túng | məˌnɪpjuˈleɪʃən
    manoeuvre | điều động, cơ động | məˈnuːvə
    marginal | nhỏ, không đáng kể | ˈmɑːdʒɪnəl
    marginally | một chút | ˈmɑːdʒɪnəli
    marvel | ngạc nhiên, kinh ngạc | ˈmɑːvəl
    maternal | thuộc về mẹ | məˈtɜːnəl
    maternalistic | mang tính mẫu tử
    meaningless | vô nghĩa | ˈmiːnɪŋləs
    meaninglessly | một cách vô nghĩa
    mechanism | cơ chế | ˈmekənɪzəm
    methodical | có phương pháp
    midwife | bà đỡ
    mingle | hòa lẫn | ˈmɪŋɡəl
    minutiae | chi tiết nhỏ nhặt | maɪˈnuːʃˌiː
    misplace | để thất lạc | mɪsˈpleɪs
    monotonous | đơn điệu | məˈnɒtənəs
    monotonously | một cách đơn điệu
    monotony | sự đơn điệu | məˈnɒtəni
    motley | pha tạp | ˈmɒtli
    mountaineer | người leo núi | ˌmaʊntɪnˈɪə
    munch | nhai ngồm ngoàm | mʌntʃ
    muscular | vạm vỡ, thuộc cơ | ˈmʌskjʊlə
    mutually | lẫn nhau | ˈmjuːtʃʊəli
    mythological | thuộc thần thoại | ˌmɪθəˈlɒdʒɪkəl
    mythology | thần thoại | mɪˈθɒlədʒi
    naive | ngây thơ | naɪˈiːv
    naively | một cách ngây thơ | naɪˈivli
    naivety | sự ngây thơ | nɑːˈiːvti
    naturalness | sự tự nhiên
    neglectful | cẩu thả, lơ là
    negligent | cẩu thả | ˈneɡlɪdʒənt
    negligently | một cách cẩu thả
    negligible | không đáng kể | ˈneɡlɪdʒɪbəl
    neutralisation | sự trung hòa
    neutralise | trung hòa
    niche | góc ngách | nɪtʃ
    nocturnal | hoạt động về đêm | nɒkˈtɜːnəl
    nondescript | tầm thường, không đặc sắc | ˈnɒndɪskrɪpt
    norms | chuẩn mực
    notable | đáng chú ý | ˈnəʊtəbl
    numb | tê | nʌm
    oblige | bắt buộc, giúp đỡ
    obscure | làm mờ, che khuất | əbˈskjʊə
    obscurely | một cách mơ hồ | əbˈskjʊəli
    occupant | người cư ngụ | ˈɒkjʊpənt
    occupational | thuộc nghề nghiệp
    oddity | điều kỳ lạ | ˈɒdɪti
    offspring | con cái, hậu duệ | ˈɒfsprɪŋ
    ordinarily | thông thường | ɔːdɪˈnærɪli
    organizational | thuộc tổ chức | ˌɔːɡənɪˈzeɪʃənəl
    ornamental | để trang trí | ˌɔːnəˈmentəl
    otter | rái cá | ˈɒtə
    outset | lúc bắt đầu | ˈaʊtset
    overalls | quần yếm
    overdraft | thấu chi | ˈəʊvədrɑːft
    oversee | giám sát | ˌəʊvəˈsiː
    overseer | người giám sát | ˈəʊvəˌsiːə
    panorama | toàn cảnh | ˌpænəˈræmə
    panoramic | toàn cảnh | ˌpænəˈræmɪk
    parasite | ký sinh trùng, kẻ ăn bám | ˈpærəˌsaɪt
    paternal | thuộc về cha | pəˈtɜːnəl
    paternalistic | gia trưởng
    pathos | nỗi xót xa | ˈpeɪˌθɒs
    paywall | tường phí | ˈpeɪwɔːl
    peacock | con công | ˈpiːkɒk
    peasant | nông dân | ˈpezənt
    pedicure | làm móng chân
    pendulous | lủng lẳng | ˈpendjʊləs
    pendulum | con lắc | ˈpendʒʊləm
    peninsula | bán đảo | pɪˈnɪnsjʊlə
    perceptive | nhạy bén | pəˈseptɪv
    perceptively | một cách nhạy bén
    perpetuate | duy trì mãi | pəˈpetʃʊeɪt
    persecute | ngược đãi | ˈpɜːsɪkjuːt
    persecution | sự ngược đãi | ˌpɜːsəˈkjuːʃən
    personalisation | sự cá nhân hóa
    personalise | cá nhân hóa
    persuasively | một cách thuyết phục
    pertinent | thích đáng, liên quan | ˈpəːtɪnənt
    phenomenal | phi thường | fɪˈnɒmɪnəl
    phenomenally | một cách phi thường
    physicality | tính thể chất
    physique | vóc dáng
    pigeon | chim bồ câu | ˈpɪdʒɪn
    pinnacle | đỉnh cao | ˈpɪnəkəl
    pioneer | đi tiên phong | ˌpaɪəˈnɪə
    placid | điềm tĩnh | ˈplæsɪd
    placidly | một cách điềm tĩnh
    plaque | mảng bám, tấm biển | plæk
    plaster | vữa thạch cao, băng dán | ˈplɑːstə
    plausibility | tính hợp lý
    plausible | hợp lý, đáng tin | ˈplɔːzɪbl
    plausibly | một cách hợp lý
    pleasurable | thú vị, dễ chịu | ˈpleʒərəbəl
    ploy | mưu mẹo | plɔɪ
    plumbing | hệ thống ống nước | ˈplʌmɪŋ
    plummet | lao thẳng xuống | ˈplʌmɪt
    plunge | lao xuống | plʌndʒ
    poetess | nữ thi sĩ | ˌpəʊɪˈtes
    poise | sự điềm tĩnh | pɔɪz
    popularization | sự phổ biến
    portable | xách tay, di động | ˈpɔːtəbəl
    portray | khắc họa | pɔːˈtreɪ
    portrayal | sự khắc họa
    possessor | người sở hữu
    posture | tư thế | ˈpɒstʃə
    pounce | vồ lấy | paʊns
    preach | thuyết giảng | priːtʃ
    preacher | người thuyết giáo | ˈpriːtʃəː
    precision | độ chính xác | prɪˈsɪʒən
    predecessor | người tiền nhiệm | ˈpriːdɪsesə
    premier | hàng đầu | ˈpremiːə
    premise | tiền đề, luận cứ | ˈpremɪs
    premises | cơ sở, khuôn viên | ˈpremɪsɪz
    primitively | một cách thô sơ
    principally | chủ yếu
    privileged | có đặc quyền | ˈprɪvlɪdʒd
    profess | tuyên bố, thừa nhận | prəˈfes
    professionalism | tính chuyên nghiệp | prəˈfeʃənəˌlɪzəm
    profound | sâu sắc | prəˈfaʊnd
    profoundly | một cách sâu sắc | prəˈfaʊndli
    prohibitive | quá đắt đỏ | prəˈhɪbɪtɪv
    prohibitively | quá mức
    proliferate | sinh sôi nhanh | prəˈlɪfəreɪt
    prolific | năng suất cao
    prolifically | một cách dồi dào
    prop | chống đỡ | prɒp
    prophet | nhà tiên tri | ˈprɒfɪt
    prophetic | mang tính tiên tri | prəˈfetɪk
    prospective | tiềm năng, tương lai | prəˈspektɪv
    protagonist | nhân vật chính | prəˈtæɡənɪst
    provisions | lương thực dự trữ | prəˈvɪʒənz
    provocative | mang tính khiêu khích | prəˈvɒkətɪv
    provocatively | một cách khiêu khích
    provoke | khiêu khích, gây ra | prəˈvəʊk
    prowl | rình mò, đi lảng vảng
    psyche | tâm lý, tâm hồn | ˈsaɪki
    psychiatric | thuộc tâm thần | ˌsaɪkiˈætrɪk
    psychiatrist | bác sĩ tâm thần
    purity | sự tinh khiết | ˈpjʊərɪti
    quarry | mỏ đá | ˈkwɒri
    quest | cuộc tìm kiếm | kwest
    quip | lời nói dí dỏm | kwɪp
    quirk | nét kỳ quặc | kwɜːk
    quirky | kỳ quặc, độc đáo | ˈkwɜːki
    radiator | bộ tản nhiệt | ˈrædɪeɪtə
    rapport | mối quan hệ hòa hợp
    rarity | sự hiếm có | ˈreərəti
    readable | dễ đọc | ˈriːdəbəl
    realism | chủ nghĩa hiện thực | ˈriəlɪzəm
    realist | người thực tế | ˈrɪəlɪst
    reap | gặt hái | riːp
    reassurance | sự trấn an
    reassure | trấn an | ˌriəˈʃʊə
    recess | giờ giải lao | rɪˈses
    recessive | lặn | rɪˈsesɪv
    recharge | sạc lại | riːˈtʃɑːdʒ
    recognisable | dễ nhận ra | ˈrekənaɪzəbl
    recognisably | một cách dễ nhận ra
    rediscover | khám phá lại
    reenact | tái hiện | riɪˈnækt
    refreshing | sảng khoái | rəˈfreʃɪŋ
    refreshingly | một cách sảng khoái
    refurbish | tân trang | riːˈfɜːbɪʃ
    refurbishment | sự tân trang
    relapse | tái phát | rɪˈlæps
    relinquish | từ bỏ | rɪˈlɪŋkwɪʃ
    reluctantly | một cách miễn cưỡng | rɪˈlʌktəntli
    remedial | để khắc phục, phụ đạo | rɪˈmiːdɪəl
    reminisce | hồi tưởng | ˌreməˈnɪs
    reminiscent | gợi nhớ | ˌreməˈnɪsnt
    remorse | sự hối hận | rɪˈmɔːs
    remorsefully | một cách hối hận
    remorseless | không hối hận, tàn nhẫn
    remorselessly | một cách tàn nhẫn
    remotely | từ xa | rɪˈmoʊtli
    removed | xa cách | rɪˈmuːvd
    render | khiến cho | ˈrendə
    rendering | bản trình bày | ˈrendərɪŋ
    renown | danh tiếng | rɪˈnaʊn
    repel | đẩy lùi, xua đuổi | rɪˈpel
    repellant | chất xua đuổi
    repertory | kho tiết mục | ˈrepətri
    repute | cho là, đồn rằng | rɪˈpjuːt
    resent | oán giận | riˈzent
    resilience | khả năng phục hồi | rɪˈzɪlɪəns
    resin | nhựa cây | ˈrezɪn
    resonate | cộng hưởng, vang vọng | ˈrezəˌneɪt
    respite | thời gian nghỉ ngơi | ˈresˌpaɪt
    restoration | sự phục hồi | restəˈreɪʃən
    restorative | có tác dụng phục hồi | rɪˈstɒrətɪv
    retention | sự giữ lại | rɪˈtenʃən
    retrace | lần theo lại | riːˈtreɪs
    revealing | tiết lộ, hở hang | rɪˈviːlɪŋ
    revere | tôn kính | rɪˈvɪə
    riveting | hấp dẫn | ˈrɪvɪtɪŋ
    robust | mạnh mẽ, vững chắc | rəʊˈbʌst
    robustly | một cách mạnh mẽ
    rotate | xoay | rəʊˈteɪt
    roundup | bản tổng hợp
    rudimentary | sơ đẳng
    rudiments | kiến thức cơ bản
    rumble | rền vang, ầm ầm
    rustle | kêu xào xạc | ˈrʌsəl
    ruthless | tàn nhẫn | ˈruːθləs
    ruthlessness | sự tàn nhẫn
    sacrifice | sự hy sinh | ˈsækrɪfaɪs
    salivate | chảy nước dãi | ˈsælɪveɪt
    saloon | quán rượu, xe sedan | səˈlun
    salvage | cứu vớt | ˈsælvɪdʒ
    salvation | sự cứu rỗi | sælˈveɪʃn
    salve | thuốc mỡ | sɑːv
    sanctity | tính thiêng liêng | ˈsæŋktɪti
    sap | nhựa cây | sæp
    sarcasm | lời mỉa mai | ˈsɑːˌkæzəm
    sarcastic | mỉa mai | sɑːˈkæstɪk
    sarcastically | một cách mỉa mai | sɑːˈkæstɪkli
    sauna | phòng xông hơi
    scathing | gay gắt | ˈskeɪðɪŋ
    scenario | kịch bản | sɪˈnɑːriəʊ
    scoff | chế giễu | skɒf
    scorn | sự khinh miệt | skɔːn
    scornful | khinh miệt | ˈskɔːnfəl
    scornfully | một cách khinh miệt | ˈskɔːnfəli
    screenplay | kịch bản phim
    screenwriter | biên kịch
    scrutinise | xem xét kỹ | ˈskruːtɪnaɪz
    sedate | điềm đạm | sɪˈdeɪt
    sedately | một cách điềm đạm
    sedentary | ít vận động | ˈsedəntəri
    seedling | cây con | ˈsiːdlɪŋ
    sentient | có tri giác | ˈsentiənt
    sentiment | tình cảm | ˈsentɪmənt
    sentimental | đa cảm | ˌsentiˈmentl
    sentimentally | một cách đa cảm
    sequel | phần tiếp theo | ˈsiːkwəl
    settee | ghế sofa nhỏ | seˈtiː
    shambles | cảnh hỗn độn | ˈʃæmbəlz
    shortlist | đưa vào danh sách rút gọn
    showy | lòe loẹt | ʃəʊi
    silhouette | hình bóng | ˌsɪlʊˈet
    simplicity | sự đơn giản | sɪmˈplɪsɪti
    sketchbook | sổ phác họa | ˈsketʃˌbʊk
    slack | nới lỏng | slæk
    slackly | một cách lỏng lẻo
    slob | người luộm thuộm | slɒb
    smug | tự mãn | smʌɡ
    smugly | một cách tự mãn
    snail | ốc sên | sneɪl
    snooze | chợp mắt | snuːz
    socialization | sự xã hội hóa
    sombre | ảm đạm | ˈsɒmbə
    sombrely | một cách ảm đạm
    somersault | cú nhào lộn | ˈsʌməˌsɒlt
    spacious | rộng rãi | ˈspeɪʃəs
    spartan | giản dị, khắc khổ | ˈspɑːtən
    specification | thông số kỹ thuật
    specimen | mẫu vật | ˈspesɪmɪn
    speculate | suy đoán | ˈspekjʊˌleɪt
    speculation | sự suy đoán | ˌspekjəˈleɪʃən
    speculative | mang tính suy đoán | ˈspekjuləˌtɪv
    sponsorship | sự tài trợ
    spontaneously | một cách tự phát | spɒnˈteɪniəsli
    sprawl | sự lan rộng | sprɔːl
    sprout | nảy mầm
    squander | phung phí | ˈskwɒndə
    staccato | ngắt quãng | stəˈkɑːtoʊ
    staggering | gây choáng váng | ˈstæɡərɪŋ
    stamina | sức bền | ˈstæmɪnə
    staple | mặt hàng chính, ghim bấm | ˈsteɪpəl
    startling | gây giật mình | ˈstɑːtlɪŋ
    startlingly | một cách đáng ngạc nhiên
    stately | trang nghiêm, uy nghi | ˈsteɪtli
    stiffen | làm cứng, cứng lại | ˈstɪfən
    stimuli | các tác nhân kích thích | ˈstɪmjʊˌlaɪ
    stoke | thêm nhiên liệu, thổi bùng | stəʊk
    strap | dây đeo | stræp
    strapping | vạm vỡ
    stray | đi lạc | streɪ
    stressfully | một cách căng thẳng
    stretching | sự kéo giãn | ˈstretʃɪŋ
    structural | thuộc cấu trúc
    structurally | về mặt cấu trúc
    stuffily | một cách ngột ngạt | ˈstʌfɪli
    stuffiness | sự ngột ngạt
    stuffy | ngột ngạt | ˈstʌfi
    stylistic | thuộc phong cách
    stylistically | về mặt phong cách
    subordinate | cấp dưới | səˈbɔːdɪnət
    substantially | đáng kể
    subtly | một cách tinh tế | ˈsʌtli
    suburban | ngoại ô | səˈbɜːbən
    suburbia | vùng ngoại ô | səˈbɜːbiə
    succession | sự kế tiếp | səkˈseʃən
    succulent | cây mọng nước | ˈsʌkjələnt
    succulently | một cách mọng nước
    suds | bọt xà phòng | sʌdz
    suffice | đủ | səˈfaɪs
    suitor | người cầu hôn | ˈsuːtə
    superficial | hời hợt, bề ngoài | ˌsuːpəˈfɪʃəl
    superficially | một cách hời hợt
    supple | mềm dẻo | ˈsʌpəl
    suspension | sự đình chỉ | səˈspenʃən
    sustainably | một cách bền vững | səˈsteɪnəbli
    swap | trao đổi | swɒp
    symptomatic | là triệu chứng của | ˌsɪmptəˈmætɪk
    synopsis | bản tóm tắt | sɪˈnɒpsɪs
    synthetic | tổng hợp | sɪnˈθetɪk
    synthetically | một cách tổng hợp
    tact | sự khéo léo | tækt
    tactful | khéo léo, tế nhị | ˈtæktfəl
    tactfully | một cách tế nhị
    tailor | thợ may | ˈteɪlə
    tangle | làm rối
    tangled | rối rắm | ˈtæŋɡəld
    tantamount | tương đương | ˈtæntəˌmaʊnt
    tantrum | cơn giận dỗi | ˈtæntrʌm
    tastebud | nụ vị giác
    taut | căng | tɔːt
    tautly | một cách căng thẳng
    tedious | tẻ nhạt | ˈtiːdɪəs
    tediously | một cách tẻ nhạt
    tedium | sự tẻ nhạt | ˈtiːdiəm
    telltale | lộ rõ | ˈtelteɪl
    temperament | tính khí | ˈtempərəmənt
    temperamental | thất thường | ˌtempərəˈmentəl
    temperamentally | một cách thất thường
    terrain | địa hình | təˈreɪn
    testament | minh chứng | ˈtestəmənt
    thereby | do đó | ðeəˈbaɪ
    timid | nhút nhát | ˈtɪmɪd
    tinker | mày mò sửa | ˈtɪŋkə
    torment | làm đau khổ | ˈtɔːment
    torturous | đau đớn, dày vò | ˈtɔːtʃərəs
    toughness | sự cứng rắn
    tract | vùng đất rộng | trækt
    trampoline | bạt nhún | ˌtræmpəˈliːn
    tranquility | sự yên tĩnh | træŋˈkwɪlɪti
    transatlantic | xuyên Đại Tây Dương
    transfix | làm sững sờ
    transit | sự vận chuyển | ˈtrænzɪt
    trauma | chấn thương | ˈtrɔːmə
    traumatic | gây chấn thương tâm lý | trɔːˈmætɪk
    trying | gây khó chịu, vất vả
    turmoil | sự hỗn loạn | ˈtɜːmɔɪl
    twitch | giật, co giật | twɪtʃ
    tycoon | ông trùm | taɪˈkuːn
    unassisted | không có sự giúp đỡ
    unconventional | khác thường
    unconvincing | thiếu thuyết phục
    unconvincingly | một cách thiếu thuyết phục
    undaunted | không nao núng
    unenviable | không đáng ghen tị
    unenviably | một cách không đáng ghen tị
    uneventful | bình lặng, êm ả | ˌʌnɪˈventfl
    uniformity | sự đồng nhất | ˌjuːnɪˈfɔːmɪti
    uninspiring | thiếu cảm hứng | ʌnɪnˈspaɪərɪŋ
    unison | sự đồng thanh | ˈjunɪsən
    unmanageable | khó kiểm soát
    unmanned | không người lái | ʌnˈmænd
    unmusical | thiếu chất nhạc
    unmusically | một cách thiếu chất nhạc
    unoccupied | trống, rảnh rỗi
    unplug | rút phích cắm | ʌnˈplʌɡ
    unreliably | một cách không đáng tin
    unscathing | không gay gắt
    unsettle | làm xáo trộn | ʌnˈsetəl
    unsettling | gây bất an
    unsustainable | không bền vững
    unsustainably | một cách không bền vững
    untangle | gỡ rối
    untangled | đã gỡ rối
    unwavering | kiên định | ʌnˈweɪvərɪŋ
    unwaveringly | một cách kiên định
    upheaval | biến động lớn | ʌpˈhiːvəl
    utensil | đồ dùng, dụng cụ | juˈtensəl
    vegetation | thảm thực vật | ˌvedʒəˈteɪʃən
    venerate | tôn kính | ˈvenəreɪt
    veneration | sự tôn kính | ˌvenəˈreɪʃən
    ventilate | thông gió | ˈventɪleɪt
    ventilation | sự thông gió | ˌventɪˈleɪʃn
    verandah | hiên nhà | vəˈrændə
    verdict | phán quyết | ˈvɜːdɪkt
    versatility | tính linh hoạt | ˌvɜːsəˈtɪlɪtiː
    vertical | thẳng đứng | ˈvɜːtɪkəl
    verve | sự hào hứng | vɜːv
    vicious | độc ác, hung bạo | ˈvɪʃəs
    viciously | một cách độc ác
    victorious | chiến thắng | vɪkˈtɔːriəs
    victoriously | một cách chiến thắng
    violet | màu tím | ˈvaɪələt
    vitality | sức sống
    voluntarily | một cách tự nguyện | ˌvɒlənˈterɪli
    voluntary | tự nguyện | ˈvɒləntri
    voracious | háu ăn, ngấu nghiến | vɔːˈreɪʃəs
    voraciously | một cách ngấu nghiến
    wares | hàng hóa | weəz
    wary | thận trọng | ˈweəri
    washtub | chậu giặt
    waterfront | khu bờ nước
    wayside | lề đường | ˈweɪsaɪd
    whilst | trong khi | waɪlst
    wicked | độc ác, xấu xa | ˈwɪkɪd
    wickedly | một cách xấu xa | ˈwɪkɪdli
    withdrawn | thu mình, trầm lặng | wɪðˈdrɔːn
    wizened | khô quắt | ˈwɪzənd
    woo | tán tỉnh, lôi kéo | wuː
    wooded | có nhiều cây | ˈwʊdɪd
    wrangle | cãi vã
    wrench | vặn mạnh | rentʃ
    wry | mỉa mai nhẹ | raɪ
    wryly | một cách mỉa mai | ˈraɪli
    zany | kỳ quặc, ngộ nghĩnh | ˈzeɪni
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
    aberration | sự lệch lạc, bất thường
    abhor | ghê tởm | əbˈhɔː
    abhorrent | đáng ghê tởm | æbˈɒrənt
    abhorrently | một cách ghê tởm
    abject | khốn khổ, thảm hại | ˈæbdʒekt
    abundantly | dồi dào, rất nhiều | əˈbʌndntli
    accountability | trách nhiệm giải trình | əˌkaʊntəˈbɪləti
    accrue | tích lũy, dồn lại | əˈkruː
    acreage | diện tích đất (mẫu Anh) | ˈeɪkrɪdʒ
    acrobatic | nhào lộn | ˌækrəˈbætɪk
    acrobatically | một cách nhào lộn
    acrobatics | nhào lộn
    additive | chất phụ gia | ˈædɪtɪv
    adept | thành thạo | əˈdept
    adhere | bám dính, tuân thủ | ædˈhɪə
    adhesion | sự bám dính | ˌædˈhiːʒən
    adornment | sự trang trí, đồ trang sức | əˈdɔːnmnt
    adulterate | pha tạp, làm giả | əˈdʌltərət
    affectation | sự làm điệu, màu mè | ˌæfekˈteɪʃən
    aghast | kinh hoàng | əˈɡɑːst
    agile | nhanh nhẹn | ˈædʒaɪl
    agility | sự nhanh nhẹn | əˈdʒɪlɪti
    allegorical | mang tính phúng dụ
    allegory | phúng dụ, ngụ ngôn | ˈælɪɡəri
    allot | phân chia, chia phần | əˈlɒt
    allotment | phần được chia
    allude | ám chỉ | əˈljuːd
    allusion | sự ám chỉ
    amorphous | vô định hình | əˈmɔfəs
    amorphously | một cách vô định hình
    anarchic | vô chính phủ, hỗn loạn | əˈnɑːkɪk
    angst | nỗi lo âu
    angsty | đầy lo âu
    angular | có góc cạnh | ˈæŋɡjulə
    angularity | sự góc cạnh
    annex | phụ lục, sáp nhập | ˈæneks
    anonymity | sự ẩn danh | ænəˈnɪmɪti
    antediluvian | cổ lỗ sĩ | ˌæntɪdɪˈluːvɪən
    anthology | tuyển tập | ænˈθɒlədʒi
    anthropological | thuộc nhân loại học
    anthropologically | về mặt nhân loại học
    anticlimactically | một cách hụt hẫng
    antidote | thuốc giải độc
    antithetical | đối lập | ˌæntɪˈθetɪkəl
    apostle | tông đồ | əˈpɒsl
    apprehend | bắt giữ | ˌæprɪˈhend
    aptitude | năng khiếu | ˈæptɪˌtjuːd
    arcane | bí ẩn, khó hiểu
    arcanely | một cách bí ẩn
    archetypal | điển hình, nguyên mẫu | ˈɑːkɪtaɪpəl
    archetype | nguyên mẫu | ˈɑːkɪtaɪp
    archival | thuộc lưu trữ | ɑːˈkaɪvl
    ardour | nhiệt huyết
    arduous | gian nan | ˈɑːdjʊəs
    arduously | một cách gian nan
    armoury | kho vũ khí | ˈɑːməri
    articulation | sự phát âm rõ, khớp nối | ɑːˌtɪkjʊˈleɪʃən
    artifact | hiện vật | ˈɑːtɪfækt
    artifice | mưu mẹo | ˈɑːtɪfɪs
    assimilate | đồng hóa, tiếp thu | əˈsɪmɪleɪt
    assimilation | sự đồng hóa | əˌsɪməˈleɪʃən
    astringent | chất làm se
    athleticism | thể lực, sự lực lưỡng | æθˈletɪsɪzəm
    attributive | thuộc ngữ | əˈtrɪbjutɪv
    attrition | sự hao mòn | əˈtrɪʃn
    attuned | hòa hợp, thích nghi
    austere | khắc khổ, giản dị | ɒˈstɪə
    austerely | một cách khắc khổ
    austerity | sự khắc khổ, thắt lưng buộc bụng
    authenticity | tính xác thực
    automate | tự động hóa | ˈɔːtəmeɪt
    autonomous | tự trị, tự chủ | ɔːˈtɒnəməs
    autonomously | một cách tự chủ
    autopilot | chế độ lái tự động | ˈɔːtəʊˌpaɪlət
    averse | không thích, phản đối | əˈvɜːs
    avian | thuộc loài chim | ˈeɪviən
    axiom | tiên đề | ˈæksɪəm
    axiomatic | hiển nhiên | ˌæksiəˈmætɪk
    babble | nói lảm nhảm, bi bô | bæbl
    banish | trục xuất | ˈbænɪʃ
    banishment | sự trục xuất | ˈbænɪʃmənt
    baroque | phong cách Baroque | bæˈrɒk
    bauble | đồ trang sức rẻ tiền | ˈbɔːbəl
    behest | mệnh lệnh, yêu cầu | bɪˈhest
    belligerence | tính hiếu chiến
    belligerent | hiếu chiến | bəˈlɪdʒərənt
    beneficiary | người thụ hưởng | ˌbenɪˈfɪʃəri
    bereft | mất mát, thiếu vắng | bəˈreft
    bereftly | một cách mất mát
    besiege | bao vây | bəˈsiːdʒ
    blandishment | lời nịnh hót | ˈblændɪʃmnt
    blight | bệnh tàn rụi cây | blaɪt
    blitz | đánh chớp nhoáng | blɪts
    blubber | mỡ cá voi | ˈblʌbə
    blubbery | béo ú | ˈblʌbəri
    blurb | lời giới thiệu ngắn (sách) | blɜːb
    bogus | giả, không có thật | ˈbəʊɡəs
    bout | trận đấu, cơn
    brandish | vung, khua (vũ khí) | ˈbrændɪʃ
    breadwinner | trụ cột gia đình
    brevity | sự ngắn gọn | ˈbrevɪti
    brim | miệng, vành (cốc, mũ) | brɪm
    brimstone | lưu huỳnh | ˈbrɪmstəʊn
    brink | bờ vực, mép | brɪŋk
    brood | ủ dột suy nghĩ | bruːd
    brouhaha | sự ồn ào náo động | ˈbruːhɑːhɑː
    buccaneer | cướp biển
    buffoonery | trò hề
    burgeoning | đang phát triển nhanh | ˈbɜːdʒənɪŋ
    buzzard | chim ó | ˈbʌzəd
    caffeinate | cho caffeine vào | ˈkæfɪˌneɪt
    calamitous | thảm khốc | kəˈlæmɪtəs
    calamitously | một cách thảm khốc
    calamity | tai họa | kəˈlæmɪti
    callous | nhẫn tâm | ˈkæləs
    callously | một cách nhẫn tâm
    calorific | sinh nhiệt, tỏa nhiệt | ˌkæləˈrɪfɪk
    capacious | rộng rãi, chứa được nhiều | kəˈpeɪʃəs
    carbonise | cacbon hóa, thiêu thành than
    catastrophically | một cách thảm khốc
    cay | đảo san hô nhỏ | kiː
    centralised | tập trung hóa
    choreographical | thuộc biên đạo múa
    choreography | biên đạo múa | ˌkɒriˈɒɡrəfi
    chronologically | theo thứ tự thời gian | ˌkrɒnəˈlɒdʒɪkli
    chronology | niên biểu, trình tự thời gian | krəˈnɒlədʒi
    chrysalis | nhộng | ˈkrɪsəlɪs
    cinematographer | giám đốc hình ảnh
    cinematography | kỹ thuật quay phim | ˌsɪnəməˈtɒɡrəfiː
    circumnavigate | đi vòng quanh (bằng đường biển) | ˌsəkəmˈnævɪɡeɪt
    circumnavigation | chuyến đi vòng quanh thế giới
    clinch | chốt, giành được | klɪntʃ
    cloister | hành lang tu viện | ˈklɔɪstə
    cloistered | biệt lập, tách biệt
    coax | dỗ dành | kəʊks
    cocoon | bọc kén, ủ kín | kəˈkuːn
    cogent | thuyết phục, chặt chẽ | kəʊdʒnt
    cogently | một cách chặt chẽ | ˈkəʊdʒntli
    cognitive | thuộc nhận thức | ˈkɒɡnɪtɪv
    collide | va chạm | kəˈlaɪd
    collider | máy gia tốc va chạm
    colloquial | thông tục, văn nói | kəˈləʊkwiəl
    colloquially | theo lối văn nói | kəˈləʊkwɪəli
    colloquium | hội thảo | kəˈləʊkwiəm
    combustion | sự đốt cháy | kəmˈbʌstʃən
    commensurately | một cách tương xứng
    commode | tủ ngăn kéo | kəˈməʊd
    commodity | hàng hóa | kəˈmɒdəti
    compellingly | một cách thuyết phục
    computerise | tin học hóa
    conciliation | sự hòa giải
    conciliatory | mang tính hòa giải
    concurrence | sự đồng thuận | kənˈkʌrəns
    condensation | sự ngưng tụ | ˌkɒndenˈseɪʃən
    condone | bỏ qua, dung túng | kənˈdəʊn
    conduit | ống dẫn, kênh dẫn
    confabulate | trò chuyện, bịa chuyện | kənˈfæbjʊleɪt
    confabulation | cuộc trò chuyện, sự bịa chuyện | kənˌfæbjʊˈleɪʃən
    confection | kẹo bánh, đồ ngọt | kənˈfekʃən
    confrontational | hay đối đầu | ˌkɒnfrənˈteɪʃənˈəl
    confrontationally | một cách đối đầu
    conglomerate | tập đoàn | kənˈɡlɒmrɪt
    conjecture | phỏng đoán | kənˈdʒektʃə
    connotation | nghĩa ngầm, hàm ý | ˌkɒnəˈteɪʃən
    connote | gợi ý, hàm ý | kəˈnəʊt
    consign | giao phó, gửi | kənˈsaɪn
    consignment | lô hàng gửi | kənˈsaɪnmənt
    consternation | sự kinh hoàng | ˌkɒnstəˈneɪʃən
    constrained | gượng gạo, bị hạn chế
    contagion | sự lây nhiễm | kənˈteɪdʒən
    contemptuous | khinh miệt | kənˈtemtʃuəs
    contemptuously | một cách khinh miệt | kənˈtemptʃuəsli
    contractual | theo hợp đồng | kənˈtrækʃəl
    contractually | theo hợp đồng
    contraption | thiết bị kỳ quặc | kənˈtræpʃən
    contrive | bày ra, xoay xở | kənˈtraɪv
    cordon | dải phong tỏa | ˈkɔːdən
    corpse | xác chết | kɔːps
    corpus | kho ngữ liệu | ˈkɔːpəs
    correlate | tương quan | ˈkɒrəleɪt
    correlation | mối tương quan | ˌkɒrəˈleɪʃən
    cosmic | thuộc vũ trụ | ˈkɒzmɪk
    cosset | nuông chiều | ˈkɒsɪt
    counsel | lời khuyên, luật sư | ˈkaʊnsəl
    counterproductive | phản tác dụng | ˌkaʊntəprəˈdʌktɪv
    counterproductively | một cách phản tác dụng
    crippling | tê liệt, gây tàn phế
    crony | bạn thân, bè phái | ˈkrəʊni
    crystallisation | sự kết tinh
    cull | chọn lọc, loại bỏ | kʌl
    cultish | giống giáo phái
    curate | tuyển chọn, sắp xếp (triển lãm) | ˈkjʊərət
    curator | người phụ trách bảo tàng | kjʊəˈreɪtə
    dampen | làm ẩm, làm giảm | ˈdæmpən
    deaden | làm giảm, làm mờ đi | ˈdedən
    decentralise | phân quyền, phi tập trung | diːˈsentrəlaɪz
    declination | độ lệch, sự nghiêng | ˌdeklɪˈneɪʃən
    deficient | thiếu hụt | dɪˈfɪʃənt
    deficiently | một cách thiếu sót | dɪˈfɪʃəntli
    delicatessen | cửa hàng đồ ăn sẵn | ˌdelɪkəˈtesən
    demystification | sự làm sáng tỏ
    demystify | làm sáng tỏ | diːˈmɪstɪfaɪ
    denotation | nghĩa đen, sự biểu thị
    denote | biểu thị, có nghĩa là | dɪˈnəʊt
    denounce | tố cáo, lên án | diˈnaʊns
    denunciation | sự tố cáo, lên án | dɪˌnʌnsiˈeɪʃən
    depraved | đồi bại | dɪˈpreɪvd
    depravity | sự đồi bại | dəˈprævɪti
    deprecate | phản đối, chê bai | ˈdeprɪkeɪt
    deprecatingly | một cách chê bai
    depressive | gây trầm cảm | dɪˈpresɪv
    derelict | bị bỏ hoang | ˈderəlɪkt
    derision | sự chế nhạo | dɪˈrɪʒən
    derisive | chế nhạo | dɪˈraɪsɪv
    derisively | một cách chế nhạo | dɪˈraɪsɪvli
    deterrent | biện pháp răn đe | dɪˈterənt
    detract | làm giảm giá trị | dɪˈtrækt
    deviant | người lệch chuẩn | ˈdiːviənt
    deviantly | một cách lệch chuẩn
    diffuse | khuếch tán, lan tỏa | dɪˈfjuːz
    diligently | một cách siêng năng | ˈdɪlɪdʒntli
    diminish | giảm bớt | dɪˈmɪnɪʃ
    disdainful | khinh khỉnh | dɪsˈdeɪnfəl
    disparage | chê bai, hạ thấp | dɪsˈpærɪdʒ
    disparagement | sự chê bai
    disparaging | chê bai | dɪsˈpærɪdʒɪŋ
    disparagingly | một cách chê bai
    dispersal | sự phân tán
    disperse | giải tán, phân tán | dɪˈspɜːs
    dissemble | giấu giếm, giả vờ | dɪˈsembəl
    dissemination | sự phổ biến | dɪˌsemɪˈneɪʃən
    dissension | sự bất đồng | dɪˈsenʃən
    distill | chưng cất
    distillation | sự chưng cất | dɪstɪˈleɪʃən
    divination | sự bói toán | ˌdɪvɪˈneɪʃən
    domesticity | cuộc sống gia đình
    drabness | sự buồn tẻ
    dribble | rê bóng, chảy nhỏ giọt | ˈdrɪbəl
    drudgery | công việc nhọc nhằn | ˈdrʌdʒəri
    dubiously | một cách ngờ vực
    dwarfism | chứng lùn | ˈdwɔːfɪzəm
    ebb | triều rút, suy giảm | eb
    eccentricity | tính lập dị
    echo | tiếng vang | ˈekəʊ
    echolocate | định vị bằng tiếng vang
    echolocation | định vị bằng tiếng vang
    economise | tiết kiệm
    ecotourism | du lịch sinh thái | ˌiːkəʊˈtʊərɪzm
    edification | sự mở mang trí óc | ˌedɪfɪˈkeɪʃən
    edifice | tòa nhà đồ sộ | ˈedɪfɪs
    edify | giáo huấn, mở mang trí óc | ˈedɪfaɪ
    egalitarian | bình đẳng chủ nghĩa | ɪˌɡælɪˈteəriən
    elasticity | độ đàn hồi | ɪlæsˈtɪsɪti
    elated | phấn khởi, hân hoan | ɪˈleɪtɪd
    elation | sự hân hoan | ɪˈleɪʃən
    electrode | điện cực | əˈlektrəʊd
    elephantine | to lớn, nặng nề | eləˈfæntin
    embed | gắn vào, nhúng vào | ɪmˈbed
    embodiment | hiện thân
    embody | thể hiện, hiện thân | ɪmˈbɒdi
    eminence | sự nổi tiếng, địa vị cao | ˈemɪnəns
    eminent | lỗi lạc, nổi tiếng | ˈemɪnənt
    emolument | tiền thù lao | ɪˈmɒljʊmənt
    emulate | noi theo, thi đua | ˈemjʊleɪt
    emulation | sự noi theo | ˌemjʊˈleɪʃən
    emulsification | sự nhũ hóa
    emulsifier | chất nhũ hóa | ˈɪimʌlsɪfaɪə
    emulsify | nhũ hóa | ɪˈmʊlsɪfaɪ
    enabler | người tạo điều kiện
    encompass | bao gồm, bao quanh | ɪnˈkʌmpəs
    encumber | gây cản trở | ɪnˈkʌmbə
    encumbrance | gánh nặng | ɪnˈkʌmbrəns
    enduringly | một cách bền bỉ
    engender | gây ra, sinh ra | ɪnˈdʒendə
    enthuse | hào hứng | enˈθjuːz
    ephemera | vật chóng tàn | ɪˈfemərə
    ephemerality | tính phù du
    epoxy | nhựa epoxy | ɪˈpɒksi
    equable | điềm đạm, ổn định
    etch | khắc axit | etʃ
    etching | tranh khắc axit | ˈetʃɪŋ
    ethos | tinh thần, nét đặc trưng | ˈiːθɒs
    euphemism | cách nói giảm nói tránh | ˈjuːfəˌmɪzəm
    euphemistic | mang tính nói giảm | ˌjuːfəˈmɪstɪk
    euphemistically | theo lối nói giảm
    euphoria | cảm giác hưng phấn | juːˈfɔːriə
    euphoric | hưng phấn | juːˈfɒrɪk
    euphorically | một cách hưng phấn
    evokingly | một cách gợi nhớ
    exalted | cao quý, cao cả | ɪɡˈzɔːltɪd
    exaltedly | một cách cao quý
    exorcism | trừ tà | ˈeksɔːsɪzəm
    exorcist | thầy trừ tà | ˈeksɔːsɪst
    extant | còn tồn tại | ekˈstænt
    extracurricular | ngoại khóa | ˌekstrəkəˈrɪkjʊlə
    exude | toát ra | ɪɡˈzjuːd
    fabled | trong truyền thuyết
    fabricate | bịa đặt, chế tạo | ˈfæbrɪkeɪt
    fabrication | sự bịa đặt
    fabulate | bịa chuyện, kể chuyện hoang đường
    fabulation | sự bịa chuyện, chuyện hoang đường
    facsimile | bản sao | fækˈsɪməli
    fallacy | ngụy biện, quan niệm sai | ˈfæləsi
    farcical | lố bịch | ˈfɑːsɪkəl
    feign | giả vờ | feɪn
    ferocity | sự dữ tợn | fəˈrɒsɪti
    fete | lễ hội | feɪt
    figuratively | theo nghĩa bóng
    flagging | suy yếu dần | ˈflæɡɪŋ
    flatout | hết tốc lực
    flightiness | tính nông nổi
    flighty | hay thay đổi, nông nổi | ˈflaɪti
    flit | bay lượn, thoắt qua | flɪt
    floe | tảng băng trôi | fləʊ
    floodgates | cửa xả lũ
    fluctuate | dao động | ˈflʌktʃueɪt
    fluctuation | sự dao động | flʌktʃuːˈeɪʃən
    forfeiture | sự mất quyền, sự tịch thu | ˈfɔːfɪtʃə
    forlorn | cô đơn, bị bỏ rơi | fəˈlɔːn
    forlornly | một cách cô đơn
    formidably | một cách đáng gờm | ˈfɔːrmɪdəbli
    fractious | cáu kỉnh, khó bảo
    frolic | vui đùa, nô đùa | ˈfrɒlɪk
    fruition | sự thành hiện thực | fruˈɪʃən
    gale | gió lớn, bão | ɡeɪl
    gambit | nước đi mở đầu, chiêu thức
    gauche | vụng về | ɡəʊʃ
    genomic | thuộc bộ gen
    genomically | về mặt bộ gen
    glitz | vẻ hào nhoáng | ɡlɪts
    glitzy | hào nhoáng | ˈɡlɪtsi
    gout | bệnh gút | ɡaʊt
    gravitate | bị hút về, hướng về | ˈɡrævɪteɪt
    gravitational | thuộc hấp dẫn | ˌɡrævɪˈteɪʃənəl
    gravitationally | về mặt hấp dẫn
    grievance | lời than phiền, nỗi bất bình | ˈɡriːvəns
    habitation | nơi cư trú | ˌhæbɪˈteɪʃən
    hamper | cản trở, giỏ đồ | ˈhæmpə
    haphazard | ngẫu nhiên, bừa bãi | hæpˈhæzəd
    haphazardly | một cách bừa bãi | hæpˈhæzədli
    hapless | xui xẻo
    happenstance | sự tình cờ | ˈhæpnˌstɑːns
    haughtily | một cách kiêu ngạo
    haughty | kiêu kỳ, kiêu ngạo | ˈhɔːti
    hauntingly | một cách ám ảnh
    headmistress | bà hiệu trưởng
    helm | bánh lái | helm
    herald | báo hiệu | ˈherəld
    hermetic | kín, kín khí | həˈmetɪk
    hermit | ẩn sĩ | ˈhɜːmɪt
    hinder | cản trở | ˈhɪndəː
    hindrance | sự cản trở | ˈhɪndrəns
    hindsight | sự nhận thức muộn | ˈhaɪnsaɪt
    histrionic | kịch tính, màu mè | hɪstriːˈɒnɪk
    histrionically | một cách kịch tính
    hitch | trục trặc, móc vào | hɪtʃ
    hitherto | cho đến nay | ˌhɪðəˈtuː
    hoist | nâng lên, kéo lên | hɔɪst
    homestead | nhà và đất vườn
    hotelier | chủ khách sạn | həʊˈteliə
    huddle | xúm lại, co cụm | ˈhʌdəl
    hull | thân tàu, vỏ hạt
    hypnotherapy | liệu pháp thôi miên | ˌhɪpnoʊˈθerəpi
    hypothesize | đưa ra giả thuyết | haɪˈpɒθɪsaɪz
    hypothetical | giả định | ˌhaɪpəˈθetɪkəl
    hysteria | sự cuồng loạn | hɪˈstɪəriə
    hysterical | cuồng loạn | hɪˈsterɪkəl
    hysterically | một cách cuồng loạn
    idiomatic | thuộc thành ngữ, tự nhiên | ˌɪdiːəˈmætɪk
    idiomatically | một cách tự nhiên (như người bản xứ)
    idiosyncratic | đặc trưng riêng, khác thường | ˌɪdiəʊsɪŋˈkrætɪk
    ignominiously | một cách nhục nhã | ˌɪɡnəˈmɪniəsli
    impeccable | hoàn hảo | ɪmˈpekəbəl
    impeccably | một cách hoàn hảo | ɪmˈpekəbli
    imperceptible | khó nhận thấy
    imperceptibly | một cách khó nhận thấy
    imposition | sự áp đặt | ˌɪmpəˈzɪʃən
    impresario | ông bầu | ˌɪmprɪˈsɑːrɪəʊ
    impressionistic | theo trường phái ấn tượng | ɪmˌpreʃəˈnɪstɪk
    impressionistically | theo lối ấn tượng
    improvisational | ngẫu hứng | ɪmprəvaɪˈzeɪʃənəl
    inartistic | thiếu tính nghệ thuật
    inchoate | mới chớm, chưa thành hình | ɪnˈkəʊət
    inchoately | một cách chưa thành hình
    incipient | mới chớm | ɪnˈsɪpiənt
    incise | rạch, khắc | ɪnˈsaɪz
    incongruity | sự không hòa hợp | ɪnkɒŋˈɡruːɪti
    incongruous | không hòa hợp | ɪnˈkɒnɡrʊuʌs
    incongruously | một cách lạc lõng
    incumbent | người đương nhiệm | ɪnˈkʌmbnt
    indignant | phẫn nộ | ɪnˈdɪɡnənt
    indignantly | một cách phẫn nộ
    indiscrete | không tách rời | ˌɪndɪsˈkriːt
    indiscretion | sự thiếu thận trọng | ˌɪndɪsˈkreʃən
    individualism | chủ nghĩa cá nhân | ˌɪndɪˈvɪdʒuəˌlɪzəm
    indolence | sự lười biếng | ˈɪndəlns
    indolent | lười biếng | ˈɪndələnt
    indolently | một cách lười biếng
    induce | gây ra, thuyết phục | ɪnˈdjuːs
    inducement | sự khuyến khích, sự cám dỗ | ɪnˈdjuːsmənt
    indulgence | sự nuông chiều | ɪnˈdʌldʒəns
    indulgently | một cách nuông chiều
    inexorability | tính không thể ngăn cản
    inexorably | không thể ngăn cản | ɪnˈeksərəbli
    infallibility | tính không thể sai lầm
    infallible | không thể sai lầm | ɪnˈfælɪbəl
    infallibly | không bao giờ sai | ɪnˈfælɪbli
    infernal | thuộc địa ngục, quỷ quái | ɪnˈfɜːnəl
    infernally | một cách quái quỷ
    informant | người cung cấp tin | ɪnˈfɔːmənt
    ingenuous | ngây thơ, chân thật
    ingenuously | một cách ngây thơ | ɪnˈdʒenjuːəsli
    ingrate | kẻ vô ơn | ˈɪnɡreɪt
    ingratiate | lấy lòng | ɪnˈɡreɪʃieɪt
    ingratiating | cố lấy lòng
    ingratiatingly | một cách lấy lòng
    innuendo | lời bóng gió | ˌɪnjuˈendəʊ
    inscrutable | khó dò, bí hiểm | ˌɪnˈskruːtəbl
    instantaneous | tức thì | ɪnstənˈteɪniəs
    instantaneously | ngay tức thì
    insular | thuộc đảo, hẹp hòi | ˈɪnsjələ
    integration | sự hội nhập, tích hợp | ˌɪntɪˈɡreɪʃən
    interlocking | khớp vào nhau
    interlude | khúc chen giữa | ˈɪntəluːd
    intermediary | người trung gian | ˌɪntəˈmiːdiəri
    interrogate | thẩm vấn | ɪnˈterəɡeɪt
    interrogation | cuộc thẩm vấn | ɪnˌterəˈɡeɪʃən
    interrogative | nghi vấn | ˌɪntəˈrɒɡətɪv
    interrogatively | theo lối nghi vấn
    intersperse | rải rác, xen kẽ | ˌɪntəˈspɜːs
    interweave | đan xen | ˌɪntəˈwiːv
    intrinsic | nội tại, vốn có | ɪnˈtrɪnzɪk
    intrinsically | về bản chất
    ironic | mỉa mai, trớ trêu | aɪˈrɒnɪk
    irrelevancy | sự không liên quan
    irrevocable | không thể hủy bỏ | ɪˈrevəkəbəl
    irrevocably | không thể thay đổi | ɪˈrevəkəbli
    jargon | biệt ngữ | ˈdʒɑːɡən
    jarring | chói tai, gây khó chịu | dʒɑːrɪŋ
    kinetic | thuộc động năng | kɪˈnetɪk
    kinetically | về mặt động năng
    knack | sở trường, mẹo khéo | næk
    lament | than khóc, thương tiếc | ləˈment
    lamentation | sự than khóc | ˌlæmənˈteɪʃən
    laryngitis | viêm thanh quản | lærɪnˈdʒaɪtɪs
    lassitude | sự mệt mỏi, uể oải | ˈlæsɪˌtjuːd
    laudatory | ca ngợi, tán dương | ˈlɔːdətri
    leaven | men nở, làm dậy men | ˈlevən
    leavening | chất làm nở
    legion | quân đoàn, vô số | ˈliːdʒən
    liaise | liên lạc, phối hợp
    locomotion | sự di chuyển | ləʊkəˈməʊʃən
    locomotive | đầu máy xe lửa | ˌləʊkəˈməʊtɪv
    loiter | la cà, lảng vảng | ˈlɔɪtə
    lurid | rùng rợn, chói gắt | ˈlʊərɪd
    luridly | một cách rùng rợn
    lyrical | trữ tình, giàu chất thơ | ˈlɪrɪkəl
    lyrically | một cách trữ tình
    lyricist | người viết lời bài hát | ˈlɪrɪsɪst
    maelstrom | xoáy nước, hỗn loạn | ˈmeɪlstrəm
    maggot | giòi | ˈmæɡət
    magnanimity | sự cao thượng | ˌmæɡnəˈnɪmɪti
    magnanimously | một cách cao thượng | mæɡˈnænɪməsli
    magnate | ông trùm | ˈmæɡneɪt
    magpie | chim ác là | ˈmæɡˌpaɪ
    malice | ác ý | ˈmælɪs
    malicious | ác ý, hiểm độc | məˈlɪʃəs
    maliciously | một cách ác ý
    malleability | tính dễ uốn
    malleable | dễ uốn, dễ dát mỏng | ˈmæliəbəl
    mangle | làm nát bét | mæŋɡl
    mariner | thủy thủ | ˈmærɪnə
    marketability | khả năng bán được
    materialisation | sự hiện thực hóa
    materialise | trở thành hiện thực
    materialism | chủ nghĩa duy vật | məˈtɪəriəlɪzəm
    materialistic | thực dụng, vật chất | məˌtɪəriəˈlɪstɪk
    maverick | người khác biệt, độc lập | ˈmævərɪk
    meagre | ít ỏi, nghèo nàn | ˈmiːɡə
    mediate | hòa giải
    mediation | sự hòa giải | ˌmiːdiˈeɪʃən
    mediocrity | sự tầm thường | miːdɪˈɒkrɪti
    melancholy | nỗi u sầu | ˈmelənkəli
    melodious | du dương | məˈləʊdiəs
    melodiously | một cách du dương
    menace | mối đe dọa | ˈmenɪs
    menacing | đe dọa | ˈmenɪsɪŋ
    menacingly | một cách đe dọa
    menial | thấp kém, tầm thường (việc) | ˈmiːniəl
    mercantile | thuộc thương mại | ˈmɜːkənˌtaɪl
    mercenary | lính đánh thuê | ˈmɜːsənəri
    merit | giá trị, công trạng | ˈmerɪt
    mesh | lưới, ăn khớp | meʃ
    mesmeric | mê hoặc, thôi miên | mezˈmerɪk
    metalled | được rải đá
    meteorological | thuộc khí tượng | ˌmiːtɪərəˈlɒdʒɪkl
    meteorology | khí tượng học | ˌmiːtɪəˈrɒlədʒi
    methodological | thuộc phương pháp luận | ˌmeθədəˈlɒdʒɪkəl
    methodologically | về mặt phương pháp
    methodology | phương pháp luận | ˌmeθəˈdɒlədʒi
    meticulously | một cách tỉ mỉ
    midwifery | nghề hộ sinh | mɪdˈwɪfəri
    mien | dáng vẻ | miːn
    milieu | môi trường xã hội | ˈmiːljɜː
    minefield | bãi mìn
    minster | nhà thờ lớn
    misdemeanor | tội nhẹ, hành vi sai trái | ˌmɪsdɪˈmiːnə
    modernism | chủ nghĩa hiện đại
    monastic | thuộc tu viện | məˈnæstɪk
    moor | đồng hoang, neo (tàu) | mʊə
    moribund | sắp chết, suy tàn | ˈmɔːrɪbʌnd
    mottled | lốm đốm
    mundanity | sự tầm thường | mʌnˈdænɪti
    munificence | sự hào phóng | mjuːˈnɪfɪsəns
    mutinous | nổi loạn | ˈmjuːtɪnəs
    mutinously | một cách nổi loạn
    myriad | vô số
    mystique | vẻ huyền bí | mɪˈstiːk
    nascent | mới hình thành | ˈneɪsənt
    neophyte | người mới vào nghề | ˈniːəˌfaɪt
    nigh | gần | naɪ
    nonchalantly | một cách thờ ơ
    nostalgia | nỗi nhớ quá khứ | nɒˈstældʒə
    nostalgic | hoài niệm
    nostalgically | một cách hoài niệm
    notoriety | tai tiếng | nəʊtəˈraɪəti
    notoriously | khét tiếng | nəˈtɔːrɪəsli
    oblique | xiên, chéo | əˈbliːk
    octogenarian | người thọ tám mươi tuổi | ˌɒktədʒɪˈneərɪən
    opacity | độ đục
    opaque | đục, mờ | əʊˈpeɪk
    opulence | sự giàu sang | ˈɒpjʊləns
    opulent | giàu sang, xa hoa | ˈɒpjʊlənt
    opulently | một cách xa hoa
    ordain | phong chức, ra lệnh | ɔːˈdeɪn
    ore | quặng | ɔː
    ornate | trang trí cầu kỳ
    ostensible | bề ngoài, có vẻ như | ɒˈstensɪbəl
    ostensibly | bề ngoài, có vẻ như | ɒˈstensɪbli
    outmoded | lỗi thời
    overlay | phủ lên, đè lên | ˌəʊvəˈleɪ
    painstaking | tỉ mỉ, cần mẫn | ˈpeɪnzˌteɪkɪŋ
    painstakingly | một cách tỉ mỉ | ˈpeɪnˌsteɪkɪŋli
    palatable | ngon miệng, chấp nhận được | ˈpælətəbəl
    palate | vòm miệng, khẩu vị | ˈpælət
    parable | truyện ngụ ngôn | ˈpærəbəl
    paradoxically | một cách nghịch lý | ˌpærəˈdɒksɪkli
    paralysingly | đến mức tê liệt
    parameter | tham số | pəˈræmɪtə
    paramount | tối quan trọng | ˈpærəmaʊnt
    parasitic | ký sinh | ˌpærəˈsɪtɪk
    parochial | hạn hẹp, thiển cận | pəˈrəʊkɪəl
    patchily | một cách không đều
    patchy | chắp vá, không đều | ˈpætʃi
    patronise | bảo trợ, ra vẻ kẻ cả
    patronising | kẻ cả
    patronisingly | một cách kẻ cả
    pedestal | bệ đỡ, chân đế | ˈpedɪstəl
    perch | đậu, đậu trên cao | pɜːtʃ
    pervasive | lan tỏa khắp nơi | pəˈveɪsɪv
    pervasiveness | sự lan tràn khắp nơi | pəˈveɪsɪvnɪs
    perverse | ngang ngạnh, trái khoáy | pəˈvɜːs
    perversity | sự ngang ngược | pəˈvɜːsɪti
    philanthropic | từ thiện | ˌfɪlənˈθrɒpɪk
    philanthropically | một cách từ thiện
    philanthropist | nhà từ thiện
    philanthropy | lòng từ thiện | fɪˈlænθrəpi
    philistine | người thô lỗ, phàm tục | ˈfɪlɪstaɪn
    physiological | thuộc sinh lý | ˌfɪziəˈlɒdʒikəl
    physiologically | về mặt sinh lý
    plumage | bộ lông chim | ˈpluːmɪdʒ
    plume | chùm lông, cột khói | pluːm
    plutocrat | tài phiệt
    polysyllabic | nhiều âm tiết | ˌpɒlɪsɪˈlæbɪk
    ponderous | nặng nề, chậm chạp | ˈpɒndərəs
    ponderously | một cách nặng nề
    porten | điềm báo
    portraiture | nghệ thuật chân dung | ˈpɔːtrɪtjʊə
    posit | đặt giả thuyết | ˈpɒzɪt
    posterity | hậu thế | pɒˈsterɪti
    postural | thuộc tư thế | ˈpɒstʃərəl
    posturing | sự làm dáng, làm bộ
    practitioner | người hành nghề | prækˈtɪʃənə
    precocious | sớm phát triển | prəˈkəʊʃəs
    precociously | một cách sớm phát triển
    preconception | định kiến | ˌpriːkənˈsepʃən
    predilection | sự ưa thích | ˌpriːdəˈlekʃn
    preeminent | xuất chúng, hàng đầu | priːˈemɪnənt
    preoccupation | mối bận tâm | ˌpriɒkjʊˈpeɪʃən
    prescriptive | mang tính quy định | prəˈskrɪptɪv
    presentational | thuộc trình bày
    preservationist | người bảo tồn
    pressurization | sự tăng áp
    pressurize | tăng áp | ˈpreʃəraɪz
    presuppose | giả định trước | ˌpriːsəˈpəʊz
    presupposition | sự giả định trước | priːsʌpəˈzɪʃn
    primeval | nguyên thủy | praɪˈmiːvəl
    prise | nạy lên | praɪz
    prissy | màu mè, khó tính | ˈprɪsi
    procedural | thuộc thủ tục | prəˈsiːdʒrəl
    profitability | khả năng sinh lời | ˌprɒfɪtəˈbɪlɪti
    proliferation | sự gia tăng nhanh | prəˌlɪfəˈreɪʃən
    prolong | kéo dài | prəʊˈlɒŋ
    promenade | lối đi dạo | ˈprɒməˌnɑːd
    promotable | có thể thăng chức
    prone | dễ bị, nằm sấp | prəʊn
    proportional | tỷ lệ, cân xứng
    proportionally | theo tỷ lệ | prəˈpɔːʃənəli
    proposition | đề xuất, mệnh đề
    proprietary | độc quyền, thuộc sở hữu | prəˈpraɪətəri
    proprietorial | thuộc quyền sở hữu
    proscribe | cấm, bài trừ | ˈprəʊskraɪb
    proscription | sự cấm đoán | prəˈskrɪpʃən
    prostrate | nằm phục xuống | ˈprɒstreɪt
    protrude | nhô ra, lồi ra | prəˈtruːd
    protrusion | chỗ lồi ra | prəˈtruːʒən
    proverbial | như tục ngữ, nổi tiếng | prəˈvɜrbiːəl
    provincial | thuộc tỉnh lẻ | prəˈvɪnʃəl
    provocation | sự khiêu khích | ˌprɒvəˈkeɪʃən
    proximal | gần gốc, ở gần | ˈprɒksɪməl
    punitive | mang tính trừng phạt | ˈpjunɪtɪv
    punitively | một cách trừng phạt
    puritanical | khắt khe, nghiêm khắc | pjʊərɪˈtænɪkəl
    pyre | giàn hỏa thiêu
    qualitative | định tính | ˈkwɒlɪtətɪv
    qualm | sự băn khoăn | kwɑːm
    quiver | run rẩy | ˈkwɪvə
    rapture | niềm vui sướng ngây ngất | ˈræptʃəː
    rapturous | hân hoan ngây ngất | ˈræptʃərəs
    rapturously | một cách hân hoan
    rebound | nảy lại, bật lại | riˈbaʊnd
    rebuke | khiển trách | riˈbjuːk
    recitation | sự đọc thuộc lòng | ˌresɪˈteɪʃən
    recluse | người sống ẩn dật
    reclusive | ẩn dật | rɪˈkluːsɪv
    reconciliation | sự hòa giải | ˌreknsɪlɪˈeɪʃn
    recourse | sự nhờ đến | rɪˈkɔːs
    recumbent | nằm ngả
    recuperate | hồi phục | rɪˈkuːpəˌreɪt
    recuperation | sự hồi phục
    recuperative | giúp hồi phục
    redundancy | sự dư thừa | rɪˈdʌndnsi
    redundantly | một cách thừa thãi
    regulatory | thuộc quy định, điều tiết | ˈreɡjʊlətri
    reissue | tái bản
    relegate | xuống hạng, giáng cấp | ˈrelɪˌɡeɪt
    remit | chuyển tiền, phạm vi trách nhiệm | rɪˈmɪt
    remittance | khoản tiền gửi | rɪˈmɪtəns
    remonstrance | lời phản đối | rɪˈmɒnstrəns
    remonstrate | phản đối, can ngăn | ˈremənstreɪt
    remorseful | hối hận | rɪˈmɔːsfʊl
    repose | sự nghỉ ngơi | rɪˈpəʊz
    reproach | trách móc | rɪˈprəʊtʃ
    reptilian | thuộc loài bò sát | repˈtɪliən
    requisition | lệnh trưng dụng | ˌrekwɪˈzɪʃən
    residual | còn sót lại | rɪˈzɪdʒʊəl
    residue | phần còn lại, cặn | ˈrezɪdjuː
    resound | vang vọng | rɪˈzaʊnd
    resounding | vang dội | rɪˈzaʊndɪŋ
    resoundingly | một cách vang dội | rɪˈzaʊndɪŋli
    resuscitate | hồi sức | rɪˈsʌsɪˌteɪt
    resuscitation | sự hồi sức
    retrospection | sự hồi tưởng
    retrospective | hồi tưởng, nhìn lại | ˌretrəˈspektɪv
    revelatory | tiết lộ điều mới
    reverb | tiếng vang (hiệu ứng) | ˈriːvɜːb
    reverberate | vang dội | rɪˈvɜːbəˌreɪt
    reverberation | sự vang vọng | riˈvɜːbəreɪʃən
    revile | chửi rủa, nhục mạ | rəˈvaɪl
    revulsion | sự ghê tởm | rɪˈvʌlʃən
    rhetoric | tu từ học, hùng biện
    rhetorical | mang tính tu từ | rɪˈtɒrɪkəl
    rhetorically | theo lối tu từ
    rickety | ọp ẹp | ˈrɪkɪti
    rife | lan tràn | raɪf
    rift | vết nứt, rạn nứt | rɪft
    romp | nô đùa | rɒmp
    romper | bộ áo liền quần (trẻ em) | ˈrɒmpə
    ruminant | động vật nhai lại | ˈruːmɪnənt
    ruminate | nhai lại, suy ngẫm | ˈruːmɪnət
    rumination | sự suy ngẫm | ˌruːmɪˈneɪʃən
    ruminative | trầm ngâm | ˈruməˌneɪdɪv
    salivary | thuộc nước bọt | səˈlaɪvəri
    sandwiched | kẹp giữa
    scavenger | loài ăn xác thối, người nhặt rác | ˈskævəndʒə
    scholarly | uyên bác, học thuật | skɒləli
    scroll | cuộn giấy, cuộn trang | skrəʊl
    secular | thế tục, phi tôn giáo | ˈsekjʊlə
    secularly | một cách thế tục
    seedy | tồi tàn, xập xệ | ˈsiːdi
    seismic | thuộc địa chấn
    selectivity | tính chọn lọc
    shamble | lê bước
    sheaf | bó, xấp | ʃiːf
    shimmer | lung linh, lấp lánh | ˈʃɪmə
    shoal | bãi cạn, đàn cá | ʃəʊl
    singe | làm cháy xém | sɪndʒ
    skew | làm lệch, xiên | skjuː
    slab | phiến, tấm dày | slæb
    slither | trườn, bò | ˈslɪðə
    smattering | chút ít hiểu biết | ˈsmætərɪŋ
    snippet | đoạn trích ngắn | ˈsnɪpɪt
    snobbery | thói trưởng giả
    solicit | gạ hỏi, thỉnh cầu | səˈlɪsɪt
    soliloquize | độc thoại
    solipsism | thuyết duy ngã | ˈsɒlɪpsɪzəm
    solitariness | sự đơn độc | ˈsɒlɪtrɪnəs
    solitary | đơn độc | ˈsɒlɪtri
    solitude | sự cô độc | ˈsɒlɪˌtjuːd
    spatial | thuộc không gian | ˈspeɪʃəl
    spatially | về mặt không gian
    spire | chóp nhọn (tháp) | spaɪə
    splinter | mảnh vụn, làm vỡ mảnh | ˈsplɪntə
    spontaneity | tính tự phát | ˈspɒntəneɪəti
    spurious | giả mạo, không xác thực | ˈspjʊəriəs
    spuriously | một cách giả mạo
    squint | liếc, nheo mắt | skwɪnt
    squirm | vặn vẹo, quằn quại | skwɜːm
    squirmy | hay vặn vẹo | ˈskwɜːmi
    stabilise | làm ổn định
    standing | vị thế, địa vị | ˈstændɪŋ
    sterility | sự vô trùng, vô sinh
    stipulate | quy định, đặt điều kiện | ˈstɪpjuˌleɪt
    stipulation | điều khoản quy định | ˌstɪpjəˈleɪʃən
    stoicism | chủ nghĩa khắc kỷ | ˈstəʊɪsɪzəm
    stratosphere | tầng bình lưu | ˈstrætəsfɪə
    stringent | nghiêm ngặt | ˈstrɪndʒənt
    stringently | một cách nghiêm ngặt
    stultify | làm đần độn, kìm hãm | ˈstʌltɪfaɪ
    stultifyingly | một cách ngột ngạt
    subsidize | trợ cấp | ˈsʌbsɪdaɪz
    subsidy | trợ cấp | ˈsʌbsɪdi
    subsist | tồn tại, sống nhờ | səbˈsɪst
    subsistence | sự sinh tồn | səbˈsɪstəns
    substantiate | chứng minh | səbˈstænʃieɪt
    succumb | không chống nổi, gục ngã | səˈkʌm
    suffuse | tràn ngập, nhuốm | səˈfjuːz
    sulphuric | thuộc axit sunfuric
    summarily | ngay lập tức, không thủ tục | səˈmerɪli
    superfluous | thừa thãi | suːˈpɜːfluəs
    superfluously | một cách thừa thãi
    surrealism | chủ nghĩa siêu thực | səˈriːlɪzəm
    surrealist | nhà siêu thực
    surreptitiously | một cách lén lút | sʌrəpˈtɪʃəsli
    swivel | xoay | ˈswɪvəl
    syllabic | thuộc âm tiết | sɪˈlæbɪk
    synthesis | sự tổng hợp | ˈsɪnθəsɪs
    tacit | ngầm hiểu | ˈtæsɪt
    tacitly | một cách ngầm hiểu
    taciturn | ít nói | ˈtæsɪtɜːn
    taciturnity | tính ít nói
    tactic | chiến thuật | ˈtæktɪk
    tactical | thuộc chiến thuật | ˈtæktɪkl
    tactically | về mặt chiến thuật
    tantalise | trêu ngươi, nhử
    tantalisingly | một cách trêu ngươi
    teem | đầy ắp, nhung nhúc | tiːm
    telescopic | thuộc kính thiên văn | telɪˈskɒpɪk
    telescopically | bằng kính viễn vọng
    tenacious | kiên trì, bám chặt | təˈneɪʃəs
    tenaciously | một cách kiên trì | təˈneɪʃəsli
    tenacity | sự kiên trì, bền bỉ | təˈnæsɪti
    testimonial | thư giới thiệu, lời chứng nhận | testɪˈməʊniəl
    tetchy | hay cáu | ˈtetʃi
    thicket | bụi rậm | ˈθɪkɪt
    timidity | sự nhút nhát | tɪˈmɪdɪti
    topographical | thuộc địa hình
    topographically | về mặt địa hình
    topography | địa hình | təˈpɒɡrəfi
    topple | đổ, lật đổ | tɒpl
    torrential | xối xả | təˈrentʃəl
    totemic | thuộc vật tổ | təʊˈtemɪk
    totter | loạng choạng | ˈtɒtə
    tranquilise | làm dịu, gây mê nhẹ
    transmitter | máy phát
    treacherous | phản bội, nguy hiểm | ˈtretʃərəs
    treacherously | một cách phản trắc
    treachery | sự phản bội | ˈtretʃəri
    trifle | chuyện nhỏ nhặt | ˈtraɪfəl
    truism | điều hiển nhiên | truːizəm
    turret | tháp nhỏ, tháp pháo | ˈtʌrɪt
    unadulterated | nguyên chất
    uncanny | kỳ lạ, khó tin
    undemonstrative | kín đáo, không bộc lộ
    undemonstratively | một cách kín đáo
    undiminishing | không suy giảm
    unencumbered | không bị vướng bận | ˌʌnɪnˈkʌmbəd
    unequivocally | một cách rõ ràng, dứt khoát | ˌʌnɪˈkwɪvəkli
    unexceptional | bình thường | ˌʌnɪkˈsepʃənəl
    unexceptionally | một cách bình thường
    unexcused | không có lý do chính đáng
    unfeasible | không khả thi | ʌnˈfiːzəbəl
    unfeasibly | một cách không khả thi
    unharried | thong thả, không bị quấy rầy
    unmediated | trực tiếp
    unnerve | làm mất bình tĩnh | ʌnˈnɜːv
    unnerving | gây bất an | ˈʌnˈnɜːvɪŋ
    unnervingly | một cách gây bất an | ˈʌnˈnɜːvɪŋlɪ
    unobtrusive | kín đáo, không gây chú ý | ʌnəbˈtruːsɪv
    unobtrusively | một cách kín đáo | ˌʌnəbˈtruːsɪvli
    unobtrusiveness | sự kín đáo
    unpromising | kém triển vọng
    unravel | gỡ rối, làm sáng tỏ | ʌnˈrævəl
    unsurpassed | vô địch, chưa ai vượt qua
    unsuspected | không ngờ tới
    utilisation | sự sử dụng, tận dụng
    utilitarian | thực dụng | juːˌtɪlɪˈteəriən
    utilize | sử dụng | ˈjuːtɪlaɪz
    vandal | kẻ phá hoại | ˈvændəl
    vandalize | phá hoại | ˈvændəlaɪz
    venomous | có nọc độc, độc ác | ˈvenəməs
    venomously | một cách độc địa | ˈvenəməsli
    verbatim | nguyên văn | vɜːˈbeɪtɪm
    verily | quả thật | ˈverəli
    veritable | thực sự
    vermin | côn trùng gây hại | ˈvɜːmɪn
    vestigial | thoái hóa, còn sót lại | veˈstɪdʒɪəl
    vestigially | một cách thoái hóa
    vicinity | vùng lân cận | vɪˈsɪnɪti
    vindicate | minh oan | ˈvɪndɪˌkeɪt
    vindication | sự minh oan | ˌvɪndɪˈkeɪʃn
    virginal | trong trắng | ˈvɜːdʒɪnəl
    virtuosity | kỹ thuật điêu luyện | ˌvɜːtjuˈɒsɪti
    virtuoso | bậc thầy, nghệ sĩ điêu luyện | ˌvɜtʃuˈəʊsəʊ
    vocational | thuộc hướng nghiệp | vəʊˈkeɪʃənəl
    voracity | sự phàm ăn, lòng ham muốn | vəˈræsɪti
    vortex | xoáy, vòng xoáy
    wallow | đằm mình, lăn lộn | ˈwɒləʊ
    wane | suy yếu, tàn dần | weɪn
    wayward | bướng bỉnh, khó lường | ˈweɪwəd
    wheeze | thở khò khè | wiːz
    whir | kêu vù vù | wɜː
    whirlwind | cơn lốc | ˈwɜːlwɪnd
    wholly | hoàn toàn | ˈhəʊli
    wistful | buồn man mác | ˈwɪstfəl
    wistfully | một cách buồn man mác
    wordage | số lượng từ
    wordsmith | người viết lách giỏi | ˈwɜːdsmɪθ
    wrack | rong biển dạt bờ | ræk
    zoologist | nhà động vật học | zəʊˈɒlədʒɪst
    zoology | động vật học | zəʊˈɒlədʒi
  `),
};
