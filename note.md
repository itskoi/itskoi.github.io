[Introduction]
Hi, thank for having me today. My name is Vo Bach Khoi. I'm an AI engineer with 3 years exp in building recommender system, chat bot rag agen system.
Before that I was a research assistant at the my univversity's NLP lab and published two conference papers.

[[WAO]]
Most recent, I worked at a startup called Wao, it is a tracking calories app where user logging foods to tracking their calories.
I did some stuffs here:
First, built the food suggestion system. it recommends the foods based on user nutrition target and fit with user's food preference.

Second, Wao Companion. It answers questions about nutrition, healthy lifestyle and the app.
The companion can break down the user inputs, planning how to do this, find relevant information, retry and fix something getting wrong, gather all retrieved information to form the final output answer.

AAn last one is that I convert team from vibecoding to spec driven at beginning of this year. making the development workflow more effective.

[[Uniquify]]
Before Wao, I worked at Uniquify, semiconductor company. I here I build a internal rag  system for soc team to quick lookup the commands for designing and testing soc. Because, at first, they need to lookup from about 2GB manual pdfs. The system cut down the lookup time from 1 min to under 5s.

That's is my quick introduction.

[WAO Companion]

### Giới thiệu về app WAO

Wao là một ứng dụng ghi lại bữa ăn để theo dõi calo, giúp người dùm giảm và tăng cân.

### Cấu trúc của WAO

Team product gồm khoảng 6 người và em là AI Engineer duy nhất trong team.

### Các dự án đã tham gia

Tính đến thời điểm hiện tại, em đã tham gia 3 projects.
Cải thiện tìm kiếm cho tính năng ghi bữa ăn bằng giọng nói, hệ thống gợi ý bữa ăn, và health agent trợ lý dinh dưỡng cho người dùng. Bên cạnh đó, em góp phần chuyển đổi team dev từ vibe coding sang spec driven dev.

### Quá trình làm một dự án

Brainstorm ý tưởng -> Làm POC -> Làm bộ đánh giá -> Integrate với hệ thống hiện tại -> Chạy thử -> Đo lường dựa trên đánh giá đã có với dữ liệu thực tế.

### Chi tiết về dự án

#### Cải tiến hệ thống search cho tính nắng ghi món ăn bằng giọng nói (Voice log).

- Mô tả tính năng: người dùng nói những món ăn và khẩu phần của món đó, hệ thống sẽ tự đồng tìm món tương ứng trong DB, và ghi vào nhật ký ăn uống của người đó.
- Yêu cầu của bài toán:
  - Không muốn dùng semantic search, chỉ dùng keyword based search.
  - Muốn cải thiện Recall@3 từ 60% lên khoảng 80%.
- Luồng search trước khi cải tiến: Recognized voice text -> LLM -> structured output which is list of items.
  Ví dụ: tôi muốn ăn canh khổ qua dồn thịt -> canh khổ qua dồn thịt.
  Trong DB sẽ có item tương ứng là Canh mướp đắng nhồi thịt heo xay; Canh mướp đắng dồn thịt cá thác lác.
- Phân tích vấn đề:
  1. Nhập nhằng từ ngữ: nhồi != dồn; nếu nói dồn thịt thì thịt ở đây là thịt gì?
  2. Đa dạng tên gọi cho vùng miền: mướp đắng và khổ qua
- Cách cải thiện: rewritten query và preclassified tags for items in DB.
  - Classified tags: processed, cooked, raw, vegetable, fish, pork, beef, ...
  - Rewruitten query: extract tags, matching ingredients also.
- Cách thu thập bộ test:
  - 500 cases từ người dùng thực tế.
  - Ground truth label là item người dùng ghi vào nhất ký ăn uống.
- Kết quả: Recall@3 tăng lên 90% k-fold với k = 5.

#### Meal Suggestion

- Mô tả tính năng: dựa trên thông tin về calo, macro, món ăn người dùng yêu thích và nhật ký ăn uống của người đùng → gợi ý món ăn phù hợp (về dinh dưỡng và sở thích)
- Yêu cầu của bài toán:
  - Gợi ý bữa người dùng có khả năng ăn thật, và vừa với lượng calo, macro còn lại trong ngày.
  - Dị ứng, chế độ ăn, ngưỡng calo tối thiểu phải đảm bảo.
- Baseline: gợi ý món ăn dựa trên filter dựa trên khoảng calories có sẵn, và dị ứng, và tags (thịt bò, thịt heo, cá, chay, ...).
- Phân tích vấn đề:
  1. Không có cá nhân: không dựa trên dữ liệu log của người dùng
  2. Không tự tính toán khẩu phần dựa trên calo và macro của người dùng.
- Cách cải thiện:
  - Two stages retrieval: retrieval -> ranking
    - Retrieval: Dựa trên log của người dùng: Candidates sẽ được lấy từ các nguồn: topp 100 most common foods (all users), user's favorite foods, user's most logging foods, and two-towers models from logging data.
    - Two towers: học sở thích theo ngữ cảnh để tìm cả món người dùng chưa từng ăn. Không xử lý dị ứng, khẩu phần hay fit calo, phần đó nằm ngoài model.
      - Meal tower: mỗi món được encode từ tên (text embedding cố định), nhóm món, cuisine, tags và dinh dưỡng (% calo từ macro, calorie density, fiber). Tỉ lêj xuất hiênj trong từng buổi (sáng, trưa, chiều, tối)
      - User tower: profile (mục tiêu, chế độ ăn, target calo và macro), thói quen 30 ngày, 20 bữa gần nhất và ngữ cảnh hiện tại (khung giờ, ngày trong tuần, lượng calo và macro đã ăn so với target). 20 bữa gần nhất được gộp bằng attention theo khung giờ, nên khi gợi ý bữa trưa thì các bữa trưa trước có trọng số cao hơn.
      - Hai tower dùng môtj lớp feed-forward 2 layers, output là vector 64 chiều đã L2-normalize. Score = dot product / temperature (0.07).
      - Training: mỗi bữa đã ghi là một positive, feature chỉ lấy dữ liệu trước thời điểm bữa đó. Dùng sampled softmax với negatives trong batch và 300 negatives ngẫu nhiên; trừ logQ để giảm popularity bias, che các negative trùng món với positive.
      - Khuyến khích món mới: bữa lặp lại chỉ có weight 0.3, bữa mới có weight 1.0.
      - Cold start: 15% mẫu được xóa thói quen dài hạn và cắt lịch sử còn tối đa 3 bữa; người dùng chưa có lịch sử dùng một vector học riêng.
      - Serving: vector của toàn bộ meal template được tính sẵn, mỗi request chỉ chạy user tower rồi tìm top K. Món mới có thể thêm mà không cần train lại vì meal tower dựa trên nội dung món.
    - Ranking: sắp xếp các candidate đã qua luật cứng và fit filter theo khả năng người dùng chọn và giữ món.
      - Model: 2 LightGBM binary (accept và keep). Preference = p(accept) × p(keep), vì có người chọn món rồi xóa khỏi nhật ký. Keep chỉ train trên các món đã được accept.
      - Features: user, meal, ngữ cảnh, tương tác user-meal (số lần đã ghi, số ngày từ lần cuối, cuisine match, độ lệch macro so với thói quen), nguồn candidate và thứ hạng trong từng nguồn, điểm two-tower, dinh dưỡng sau khi chỉnh khẩu phần.
      - Fit score không đưa vào ranker, để tách "thích" và "phù hợp".
      - Position bias: vị trí hiển thị là một feature khi train, khi score thì cố định ở slot 1. Một phần nhỏ request được xáo thứ tự để có dữ liệu ít bị ảnh hưởng bởi vị trí.
      - Chọn model: so LightGBM với DCN-v2 trên cùng feature. Chọn LightGBM vì DCN-v2 không hơn có ý nghĩa (accepted và kept per user +0.0018, CI -0.0045 → +0.0083).
      - Đánh giá: NDCG@5 và GAUC theo từng người dùng, calibration vì p(accept) và p(keep) được nhân với nhau, và A/B giả lập trên ngày 84-90.
      - Danh sách cuối: chọn 3-5 bữa đa dạng từ kết quả ranker, gồm cả món quen và món mới, bỏ các bữa quá giống nhau.
