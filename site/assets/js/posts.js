/* =========================================================
   posts.js — 文章数据（Markdown 原文）
   由「若叶手记 · 本地写作台」自动生成 / 更新，也可以手动编辑。
   字段：slug / title / excerpt / date / category / tags / cover /
        pinned / math / draft / likes / updated / body
   ========================================================= */
window.BLOG_POSTS = [
  {
    slug: "year-2026",
    title: "2026 年终总结：在叶子落下的地方",
    excerpt: "这一年写了 12 篇题解，打了 37 场 CF，拿了第一块银牌，也终于把博客重新做了一遍。",
    date: "2026-12-31",
    category: "essay",
    tags: ["年终总结", "碎碎念", "生活"],
    pinned: true,
    likes: 42,
    body: `::: note 写在前面
又到了一年最后一天。窗外没什么雪，只有风。按照惯例，用一篇流水账和 2026 好好告个别。
:::

## 一、关于算法

今年一共打了 **32 场 Codeforces**，rating 从年初的 1432 掉到了 1391。

## 二、关于三块铁牌

四月打了浙江省赛，差点铜牌都没偷到。

六月去了贵州。本来是第一次拿邀请银挺高兴，结果出题人std是假的，导致都不敢说自己邀请赛打了银。

暑假找两个网友凑了十场暑假营，感觉基本都是被带飞。

然后就是区域赛，成功批发铁牌:

2026.10.25 成都铁
2026.11.08 乐山铁
2026.11.15 沈阳铁

![soyo](assets/img/desk-mutsumi.webp "")

## 三、关于这个小站

- 耗时30min,100积分使用 **workbuddy** 构建而成
- 首页换成大幅水彩插画，加了飘落的光点与叶片；
- 文章页重写了 Markdown 排版、代码高亮、目录跟随；

服务端相关的能力（登录、评论、数据同步）暂时留空。

::: tip 碎碎念
还是想搏一个善始善终
:::

明天会更好。`,
  },
  {
    slug: "dp-optimization",
    title: "动态规划优化方法",
    excerpt: "从状态设计、前缀和 / 最值、数据结构、矩阵倍增、位运算到卷积，系统梳理动态规划常见的六类优化思路。",
    date: "2026-09-18",
    category: "dp",
    tags: ["动态规划", "优化", "笔记"],
    math: true,
    likes: 18,
    body: `动态规划的核心瓶颈往往不在「会不会写转移」，而在**状态规模**与**转移代价**。当朴素 DP 的复杂度撑不住数据范围时，通常可以从以下六个方向入手：

| 序号 | 优化类别 | 核心手段 | 典型降幅 | 关键条件 |
|:---:|:---|:---|:---|:---|
| 01 | **状态设计** | 滚动数组、值域交换、等价合并 | $O(n^2)\\to O(n)$ / $O(nW)\\to O(nV)$ | 维度可推导 / 值域小 |
| 02 | **前缀和 / 前缀最值** | 预处理 → $O(1)$ 查区间 | $O(n^2)\\to O(n)$ | 转移含区间和 / 前缀 min·max |
| 03 | **数据结构** | 单调队列、BIT、线段树 | $O(n^2)\\to O(n\\log n)$ | 需要滑动窗口 / 偏序 / 区间查询 |
| 04 | **矩阵快速幂 & 倍增** | 阶段跳跃 $O(\\log T)$ | $O(T)\\to O(\\log T)$ | 转移规则恒定、阶段数极大 |
| 05 | **位运算** | \`bitset\` 压位批量转移 | 再除以 $\\approx 64$ | 布尔 DP / 可达性 |
| 06 | **卷积** | FFT / NTT / FWT / 分治 | $O(n^2)\\to O(n\\log n)$ | 转移是显式卷积 / 多项式乘法 |

> **使用建议**：先审视状态定义能否瘦身（01），再看转移是否含区间聚合（02），然后判断是否需要数据结构维护（03），最后才考虑矩阵、卷积等。

## 1. 状态设计上优化 DP

> **核心理念**：好的状态定义直接决定复杂度下界。能推导的不存，能合并的不拆。

### 1.1 滚动数组 — 优化空间

当 \`dp[i][*]\` 只依赖 \`dp[i-1][*]\` 时，用两行（或一行倒序）代替完整二维表。

**01 背包 — 一维倒序**：

\`\`\`cpp
// 原始: dp[i][j] = max(dp[i-1][j], dp[i-1][j-w] + v)
// 优化: 倒序枚举 j，用一维数组
for (int i = 1; i <= n; i++)
    for (int j = W; j >= w[i]; j--)
        dp[j] = max(dp[j], dp[j - w[i]] + v[i]);
\`\`\`
**01 背包 — 轮换数组**：
\`\`\`cpp
// 使用两个数组轮换方式优化枚举
vector<ll> dp(W + 1);
for (int i = 1; i <= n; i++) {
    vector<ll> nxt = dp;
    for (int j = w[i]; j <= W; j++)
        nxt[j] = max(nxt[j], dp[j - w[i]] + v[i]);
    dp = move(nxt);
}
\`\`\`

> 完全背包正序，多重背包在模同余类上单调队列（见第 03 节）。

---

### 1.2 值域交换 — 优化时间

当「原值域很大、目标函数值域很小」时，把目标函数值变成 DP 维度。

**问题**：$N \\le 100$ 个物品，背包容量 $W \\le 10^9$，但每个物品价值 $v_i \\le 1000$。求能装下的最大总价值。

> 传统 \`dp[i][w]\` → $W$ 太大；改为 \`dp[i][v]\` = 达到价值 $v$ 的最小重量。

\`\`\`cpp
// dp[s] = 达到总价值 s 所需的最小重量
fill(dp, dp + maxV + 1, INF);
dp[0] = 0;
for (int i = 1; i <= n; i++)
    for (int s = maxV; s >= v[i]; s--)
        dp[s] = min(dp[s], dp[s - v[i]] + w[i]);
// 答案: max s where dp[s] ≤ W
\`\`\`

复杂度从 $O(N \\cdot W)$ 降为 $O(N \\cdot \\sum v_i)$。

---

## 2. 前缀和、前缀最值优化 DP

### 2.1 前缀和 — 消除区间求和

当转移涉及 \`sum(l, r)\` 时，预处理前缀和 $pre[i] = Σ_{k=1..i} a[k]$：

\`\`\`cpp
sum(l, r) = pre[r] - pre[l-1]   // O(1)
\`\`\`

**例**：$dp[i] = min_{j < i} (dp[j] + sum(j+1, i))$



---

### 2.2 前缀最值 / 前缀最小值

维护 $best[i] = min_{j ≤ i} f(j)$，转移时 $O(1)$ 取用。


**直接应用**：

\`\`\`cpp
int best = INF;
for (int i = 1; i <= n; i++) {
    dp[i] = a[i] + best;      // best = min_{j < i} (dp[j] - pre[j])
    best = min(best, dp[i] - pre[i]);
}
\`\`\`

> 这本质上是把 $O(n^2)$ 的枚举 $j$ 压缩成 $O(n)$ 的滚动最值。

---

### 2.3 例题：分组最小极差

有 $n$ 个元素，第 $i$ 个能量值为 $a_i$。每次魔法选择**至少 $k$ 个**元素，消耗魔力等于所选元素能量值的**极差**（最大值 − 最小值）。要求每个元素恰好被使用一次，求最小总魔力。

**数据范围**：$1 \\le k \\le n \\le 3 \\times 10^5$，$0 \\le a_i \\le 10^9$。

排序后线性 DP：

$$\\mathrm{dp}_i = \\min_{j=0,\\, i-j \\ge k}^{i-1} \\bigl(\\mathrm{dp}_j + a_i - a_{j+1}\\bigr)$$

把 $\\mathrm{dp}_j - a_{j+1}$ 看成整体，维护前缀最小值即可 $O(n)$。

\`\`\`cpp
#include <bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;

void solve() {
    int n, k;
    cin >> n >> k;
    vector<int> a(n + 1);
    for (int i = 1; i <= n; i++) cin >> a[i];
    vector<ll> dp(n + 1, INT_MAX);
    dp[0] = 0;
    sort(a.begin() + 1, a.end());
    ll minl = INT_MAX;
    for (int i = 1; i <= n; i++) {
        if (i >= k) minl = min(minl, dp[i - k] - a[i - k + 1]);
        dp[i] = min(dp[i], minl + a[i]);
    }
    cout << dp[n] << endl;
}

int main() {
    cin.tie(0)->ios::sync_with_stdio(false);
    solve();
    return 0;
}
\`\`\`

## 3. 数据结构优化 DP

### 3.1 单调队列优化

**适用形式**：转移需要滑动窗口内的最值。

\`\`\`cpp
dp[i] = f(i) + min/max_{j ∈ [i-k, i-l]} ( g(j) )    其中 g(j) 只与 j 有关
\`\`\`

**模板**（以求 min 为例）：

\`\`\`cpp
deque<int> q;  // 存下标，对应 g 值单调递增
for (int i = 1; i <= n; i++) {
    while (!q.empty() && q.front() < i - k) q.pop_front();
    if (!q.empty()) dp[i] = f(i) + g(q.front());
    int new_idx = i - l + 1;
    if (new_idx >= 0) {
        while (!q.empty() && g(q.back()) >= g(new_idx)) q.pop_back();
        q.push_back(new_idx);
    }
}
\`\`\`

---

### 3.2 树状数组 (Fenwick) — 偏序查询

当转移需要「值在某个范围内的最优前驱」：

\`\`\`cpp
dp[i] = max_{j < i, a[j] < a[i]} dp[j] + 1     (LIS)
\`\`\`

**BIT 维护值域上的前缀 max**：

\`\`\`cpp
struct BIT {
    vector<int> tree;
    int n;
    BIT(int n) : n(n), tree(n + 1, 0) {}
    void update(int idx, int val) {
        for (; idx <= n; idx += idx & -idx)
            tree[idx] = max(tree[idx], val);
    }
    int query(int idx) {
        int res = 0;
        for (; idx > 0; idx -= idx & -idx)
            res = max(res, tree[idx]);
        return res;
    }
};

BIT bit(MAX_VAL);
for (int i = 0; i < n; i++) {
    dp[i] = bit.query(a[i] - 1) + 1;
    bit.update(a[i], dp[i]);
}
\`\`\`

**推广**：二维 BIT 可处理 $j < i,\\ a[j] < a[i],\\ b[j] < b[i]$ 等二维偏序。

---

### 3.3 线段树 — 动态区间查询

当 BIT 只能做前缀查询，而需求涉及任意区间时，用线段树。

| DP 类型 | 线段树用法 |
|---------|-----------|
| 区间调度 DP | 扫描 $r$，线段树维护每个 $l$ 的 \`dp[l-1] + val(l,r)\` |
| 带位置约束的 DP | 维护 \`dp[j]\` 的区间最值 |
| 动态规划 + 区间加 | 懒标记批量更新 |

\`\`\`cpp
// 例: 给定若干区间 [l,r,w]，选不重叠的区间使得 w 和最大
// dp[r] = max(dp[r-1], max_{区间终点=r} (dp[l-1] + w))
sort(intervals by r);
线段树维护 dp 前缀最大值;
for (auto [l, r, w] : intervals) {
    dp[r] = max(dp[r], query(1, l - 1) + w);
    update(r, dp[r]);
}
\`\`\`

---

### 3.4 [例题：P2627 Mowing the Lawn G](https://www.luogu.com.cn/problem/P2627)

$N$ 只奶牛排成一排，效率 $E_i$。若连续选择超过 $K$ 只则罢工。求最大效率。

状态定义：$\\mathrm{dp}_{i,0/1}$ 表示以 $i$ 结尾、第 $i$ 只选/不选的最大效率。

$$
\\begin{aligned}
\\mathrm{dp}_{i,0} &= \\max(\\mathrm{dp}_{i-1,0},\\ \\mathrm{dp}_{i-1,1}) \\\\
\\mathrm{dp}_{i,1} &= \\max_{j=\\max(i-k,0)}^{i-1} (\\mathrm{dp}_{j,0} + \\mathrm{pre}_i - \\mathrm{pre}_j)
\\end{aligned}
$$

把 $\\mathrm{dp}_{j,0} - \\mathrm{pre}_j$ 作为区间待查询值，单调队列维护窗口最值：

\`\`\`cpp
void solve() {
    int n, k;
    cin >> n >> k;
    vector<ll> a(n + 1);
    vector<array<ll, 2>> dp(n + 1, {0LL, 0LL});
    vector<ll> pre(n + 1);
    deque<pair<ll, ll>> Q;
    for (int i = 1; i <= n; i++) cin >> a[i], pre[i] = pre[i - 1] + a[i];
    ll ans = 0;
    Q.emplace_back(0LL, 0LL);
    for (int i = 1; i <= n; i++) {
        while (!Q.empty() && Q.front().first < i - k) Q.pop_front();
        dp[i][0] = max(dp[i - 1][0], dp[i - 1][1]);
        dp[i][1] = Q.front().second + pre[i];
        while (!Q.empty() && Q.back().second <= dp[i][0] - pre[i]) Q.pop_back();
        Q.emplace_back(i, dp[i][0] - pre[i]);
        ans = max({ans, dp[i][0], dp[i][1]});
    }
    cout << ans << endl;
}
\`\`\`

## 4. 矩阵快速幂 & 倍增优化 DP

### 4.1 核心思想

当 DP 的**阶段数 $T$ 极大**（如 $10^{18}$），但**每阶段转移规则完全相同且只依赖固定数量的前序状态**时，将转移写成矩阵乘法，用快速幂 $O(d^3 \\log T)$ 跳阶段。

---

### 4.2 线性递推 → 矩阵形式

**例 — Fibonacci**：

\`\`\`cpp
F[n]   = F[n-1] + F[n-2]
F[n-1] = F[n-1]
\`\`\`

写成矩阵：

$$
\\begin{bmatrix} F[n] \\\\ F[n-1] \\end{bmatrix}
=
\\begin{bmatrix} 1 & 1 \\\\ 1 & 0 \\end{bmatrix}
\\begin{bmatrix} F[n-1] \\\\ F[n-2] \\end{bmatrix}
$$

---

### 4.3 矩阵快速幂模板

\`\`\`cpp
using Matrix = vector<vector<long long>>;

Matrix mul(const Matrix& A, const Matrix& B, int mod) {
    int n = A.size(), m = B[0].size(), p = B.size();
    Matrix C(n, vector<long long>(m, 0));
    for (int i = 0; i < n; i++)
        for (int k = 0; k < p; k++) {
            if (A[i][k] == 0) continue;
            for (int j = 0; j < m; j++)
                C[i][j] = (C[i][j] + A[i][k] * B[k][j]) % mod;
        }
    return C;
}

Matrix power(Matrix A, long long k, int mod) {
    int n = A.size();
    Matrix res(n, vector<long long>(n, 0));
    for (int i = 0; i < n; i++) res[i][i] = 1;
    while (k) {
        if (k & 1) res = mul(res, A, mod);
        A = mul(A, A, mod);
        k >>= 1;
    }
    return res;
}
\`\`\`

> 优化：\`if (A[i][k] == 0) continue;\` 利用稀疏性，实测快 2~10 倍。

---

### 4.4 图上定长路径计数

有向图邻接矩阵 $G$，求 $u \\to v$ 恰好走 $k$ 步的路径数：$ans = (G^k)[u][v]$。

---

### 4.5 倍增优化 (Binary Lifting)

与矩阵快速幂等价，写法更直观。适合「步数很大」的 DP。

\`\`\`cpp
// nxt[t][i] = 从 i 走 2^t 步到达的位置
for (int t = 1; t < LOG; t++)
    for (int i = 1; i <= n; i++)
        nxt[t][i] = nxt[t - 1][nxt[t - 1][i]];

int cur = start;
for (int t = 0; t < LOG; t++)
    if (k & (1LL << t))
        cur = nxt[t][cur];
\`\`\`

---

### 4.6 自动机上的 DP

AC 自动机 / 数位 DP：状态数有限（$\\le 2000$），转移用矩阵快速幂处理极大长度。

\`\`\`
给定禁止串集合，求长度为 L 的不含任何禁止串的字符串个数。
1. 建 AC 自动机
2. 建转移矩阵 M: M[i][j] = 从状态 i 到 j 的合法字符数
3. ans = (M^L)[root][*] 的和
\`\`\`

---

### 4.7 例题：[Field Watering Plan](https://atcoder.jp/contests/awc0021/tasks/awc0021_e?lang=en)

连续 $N$ 天浇水，每天选方法 A 或 B。若前一天选了 A，当天成长量减半（基于基础值 $a/b$，不连锁折半）。

$$
\\begin{aligned}
\\mathrm{dp}_A[i] &= \\max\\bigl(\\mathrm{dp}_A[i-1] + \\lfloor a/2 \\rfloor,\\ \\mathrm{dp}_B[i-1] + a\\bigr) \\\\
\\mathrm{dp}_B[i] &= \\max\\bigl(\\mathrm{dp}_A[i-1] + \\lfloor b/2 \\rfloor,\\ \\mathrm{dp}_B[i-1] + b\\bigr)
\\end{aligned}
$$

写成 $2 \\times 2$ 转移矩阵，矩阵快速幂 $O(\\log N)$：

\`\`\`cpp
#include <iostream>
#include <array>
#include <algorithm>
using namespace std;

int main() {
    long N, a, b;
    cin >> N >> a >> b;
    const auto prod{[](const array<long, 4>& lhs, const array<long, 4>& rhs) {
        return array<long, 4>{{
            max(lhs[0] + rhs[0], lhs[1] + rhs[2]),
            max(lhs[0] + rhs[1], lhs[1] + rhs[3]),
            max(lhs[2] + rhs[0], lhs[3] + rhs[2]),
            max(lhs[2] + rhs[1], lhs[3] + rhs[3])
        }};
    }};
    array<long, 4> ans{{a / 2, b / 2, a, b}}, coef{ans};
    --N;
    while (N) {
        if (N & 1) ans = prod(ans, coef);
        coef = prod(coef, coef);
        N /= 2;
    }
    cout << ranges::max(ans) << endl;
    return 0;
}
\`\`\`

## 5. 位运算优化

当 DP 的每一维只有 **0/1（布尔值）**，且转移是**批量位运算**时，用 \`std::bitset\` 将 64 个状态压缩为一个 \`uint64_t\`，复杂度直接除以 64。

**核心思想**：布尔 DP 的转移本质是 bitwise OR / AND / shift，正好映射到 \`bitset\` 的原语。

---

### 5.1 01 背包存在性（可达性）

问题：$N$ 个物品，每个体积 $w_i$，问哪些总体积可以恰好装满。

\`\`\`cpp
// 朴素: dp[j] |= dp[j - w];    O(NW) 布尔操作
// bitset 优化:
bitset<MAXW + 1> dp;
dp[0] = 1;
for (int i = 1; i <= n; i++)
    dp |= dp << w[i];           // 批量移位 + OR，一次处理 64 个状态
// 复杂度: O(NW / 64)
\`\`\`

> 经典题：$N \\le 100,\\ W \\le 10^5$ → 朴素 $10^7$ 可过，但 $W \\le 10^6$ 时 bitset 是唯一解。

---

### 5.2 多重背包存在性（二进制拆分 + bitset）

\`\`\`cpp
bitset<MAXW + 1> dp;
dp[0] = 1;
for (int i = 1; i <= n; i++) {
    int cnt = c[i], w = w[i];
    for (int k = 1; cnt >= k; k <<= 1) {
        dp |= dp << (k * w);
        cnt -= k;
    }
    if (cnt) dp |= dp << (cnt * w);
}
\`\`\`

---

### 5.3 子集和 / 可达性 DP 的通用模式

\`\`\`cpp
bitset<MAXN> dp;
dp[0] = 1;

// 转移 1: 加一个数 v → 左移
dp |= dp << v;

// 转移 3: 图可达性 (传递闭包)
for (int k = 0; k < n; k++)
    for (int i = 0; i < n; i++)
        if (reach[i][k])
            reach[i] |= reach[k];    // O(n³/64)
\`\`\`

---

### 5.4 Shift-And 字符串匹配

\`\`\`cpp
bitset<MAXM> mask[256];
for (int i = 0; i < m; i++)
    mask[pattern[i]][i] = 1;

bitset<MAXM> D;
for (int i = 0; i < n; i++) {
    D = (D << 1) | 1;
    D &= mask[text[i]];
    if (D[m - 1]) { /* 匹配成功，终点 i */ }
}
// 复杂度 O(nm/64)
\`\`\`

---

### 5.5 经典题目速查

| 题目 | 状态 | bitset 转移 | 复杂度 |
|------|------|------------|--------|
| 01 背包可达性 | \`dp[j]\` 能否恰好装满 $j$ | \`dp \\|= dp << w\` | $O(NW/64)$ |
| 多重背包可达性 | 同上 + 二进制拆分 | \`dp \\|= dp << (k*w)\` | $O(N \\cdot \\log C \\cdot W/64)$ |
| 子集和计数 | 每个体积是否可达 | 同上 | $O(NW/64)$ |
| 图传递闭包 | \`reach[i][j]\` | \`reach[i] \\|= reach[k]\` | $O(n^3/64)$ |
| Shift-And 匹配 | 匹配位置 bitset | \`D = (D<<1)\\|1; D &= mask[c]\` | $O(nm/64)$ |

---

### 5.6 局限性

- **只能做布尔 DP**（存在性 / 可达性），不能求 max / min / sum
- **值域必须是连续的整数索引**（bitset 天然是定长数组）
- 需要 C++ \`std::bitset\`（或手写 \`vector<uint64_t>\` 做大位宽）

## 6. 卷积优化 DP

> 本节难度较高，适用于转移呈显式卷积 / 多项式乘法形式。

### 6.1 卷积形式与 FFT/NTT

当转移是标准的**离散卷积**时：

$$c[k] = \\sum_{i=0}^{k} a[i] \\times b[k-i] \\quad \\Rightarrow \\quad c = a \\otimes b$$

朴素 $O(n^2)$，FFT/NTT 降为 $O(n \\log n)$。

- **FFT**：复数域，有精度误差，模数任意
- **NTT**：模意义下无精度误差，需模数满足 $p = c \\cdot 2^k + 1$（如 998244353）

\`\`\`cpp
void ntt(vector<long long>& a, bool invert) {
    int n = a.size();
    for (int i = 1, j = 0; i < n; i++) {
        int bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) swap(a[i], a[j]);
    }
    for (int len = 2; len <= n; len <<= 1) {
        long long wlen = power(G, (MOD - 1) / len, MOD);
        if (invert) wlen = power(wlen, MOD - 2, MOD);
        for (int i = 0; i < n; i += len) {
            long long w = 1;
            for (int j = 0; j < len / 2; j++) {
                long long u = a[i + j];
                long long v = a[i + j + len / 2] * w % MOD;
                a[i + j] = (u + v) % MOD;
                a[i + j + len / 2] = (u - v + MOD) % MOD;
                w = w * wlen % MOD;
            }
        }
    }
    if (invert) {
        long long inv_n = power(n, MOD - 2, MOD);
        for (int i = 0; i < n; i++) a[i] = a[i] * inv_n % MOD;
    }
}
\`\`\`

---

### 6.2 背包方案的生成函数

**01 背包**（每种物品选或不选）：

$$P(x) = \\prod_{i=1}^{N} (1 + x^{w_i})$$

$[x^s]P(x)$ 就是恰好装满体积 $s$ 的方案数。

**完全背包**（每种物品无限）：

$$P(x) = \\prod_{i=1}^{N} \\frac{1}{1 - x^{w_i}}$$

用分治 NTT 合并，$O(n \\log^2 n)$。

---

### 6.3 分治 NTT（多项式乘法合并）

\`\`\`cpp
vector<long long> solve(int l, int r) {
    if (l == r) return poly[l];
    int mid = (l + r) >> 1;
    auto L = solve(l, mid);
    auto R = solve(mid + 1, r);
    return multiply(L, R);
}
\`\`\`

---

### 6.4 分治 FFT（CDQ + FFT）— 自依赖卷积

当 DP 的转移自身是卷积形式时：

$$f[0] = 1,\\quad f[n] = \\sum_{i=0}^{n-1} f[i] \\times g[n-i]$$

**CDQ 分治 + FFT**：

\`\`\`cpp
void cdq_fft(int l, int r) {
    if (l == r) return;
    int mid = (l + r) >> 1;
    cdq_fft(l, mid);

    vector<long long> A(mid - l + 1), B(r - l + 1);
    for (int i = l; i <= mid; i++) A[i - l] = f[i];
    for (int i = 0; i <= r - l; i++) B[i] = g[i];

    auto C = multiply(A, B);
    for (int i = mid + 1; i <= r; i++)
        f[i] = (f[i] + C[i - l]) % MOD;

    cdq_fft(mid + 1, r);
}
\`\`\`

典型应用：**Catalan 数**、**划分数**等自卷积定义的序列。

---

### 6.5 子集卷积 (FWT / FMT)

当 DP 的状态是**位掩码**，且转移涉及子集/超集关系时：

$$f[\\mathrm{mask}] = \\sum_{\\mathrm{sub} \\subseteq \\mathrm{mask}} g[\\mathrm{sub}] \\times h[\\mathrm{mask} \\setminus \\mathrm{sub}]$$

**FWT (Fast Walsh-Hadamard Transform)**：$O(n \\cdot 2^n)$。

| 卷积类型 | 变换 | 含义 |
|----------|------|------|
| OR 卷积 (子集) | \`a[i+len] += a[i]\` | $i \\cup j = \\mathrm{mask}$ |
| AND 卷积 (超集) | \`a[i] += a[i+len]\` | $i \\cap j = \\mathrm{mask}$ |
| XOR 卷积 | 蝴蝶变换 | $i \\oplus j = \\mathrm{mask}$ |

---

### 6.6 技巧速查

| 技巧 | 复杂度 | 适用场景 |
|------|--------|----------|
| 单次 FFT/NTT | $O(n \\log n)$ | 两个多项式的卷积 |
| 分治 NTT | $O(n \\log^2 n)$ | $N$ 个多项式相乘（背包方案） |
| 分治 FFT | $O(n \\log^2 n)$ | 自依赖卷积（Catalan 等） |
| FWT | $O(n \\cdot 2^n)$ | 子集/超集/XOR 卷积（状压 DP） |
| 生成函数 + 多项式求逆 | $O(n \\log n)$ | 完全背包方案数 |
| 多项式 exp | $O(n \\log n)$ | 集合划分计数等组合问题 |`,
  },
  {
    slug: "abc474",
    title: "AtCoder Beginner Contest 474",
    excerpt: "要使得输入1,2,3后反回与输入不同且在1,2,3内的数.考虑在一个大小为3的环上移动,输出 . 判定当前离开的人是否属于该分组，先得出该位置隶属分组，然后",
    date: "2026-09-06",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `## A - Not X

要使得输入1,2,3后反回与输入不同且在1,2,3内的数.考虑在一个大小为3的环上移动,输出 $x \\bmod3+1$.

\`\`\`cpp
void solve(){
    int x;cin>>x;
    cout<<(x)%3+1<<endl;
}
\`\`\`

## B - Exit Order

  
判定当前离开的人是否属于该分组，先得出该位置隶属分组，然后计算出分组统率区间,最后判定当前人是否属于该分组。

\`\`\`cpp
void solve(){
    int n;cin>>n;
    vector<ll>a(n+1);
    for(int i=1;i<=n;i++){
        cin>>a[i];
        int rk=(i-1)/10+1;//得出分组
        int r=rk*10;//得出分组右区间
        int l=(rk-1)*10+1;//得出分组左区间
        if(a[i]>=l&&a[i]<=r) continue;
        cout<<"No"<<endl;
        return;
    }
    cout<<"Yes"<<endl;
}
\`\`\`

## C - Remove and Append

  
每次删除数值为x的数,然后插入末尾。求q次删除后数组状态。  
维护排列中值为 $x$ 的位置,考虑删除数后直接对该值的原位置打一个标记,然后在末尾加入该值。  
每次如果遍历到删除标记就不进行输出。  
这样维护时空复杂度均为 $O(n+q)$

\`\`\`cpp
void solve(){
    int n,q;
    cin>>n>>q;
    vector<ll>a(n+q+1),p(n+1);
    for(int i=1;i<=n;i++){
        cin>>a[i];
        p[a[i]]=i;
    }
    int ed=n+1;
    for(int i=1;i<=q;i++){
        int x;cin>>x;
        a[p[x]]=0;
        a[ed]=x;
        p[x]=ed;
        ++ed;
    }
    for(int i=1;i<=n+q;i++) {
        if(a[i]) cout<<a[i]<<' ';
    }
    cout<<endl;
}
\`\`\`

## D - Outweigh

  
如果存在某个位置$ a_i>b_i$ 直接赋值极大值$w_i=10^{18}$,否则赋值极小值 $w_i=1$,显然这样赋值最优,  
且当至少一个 $a_i>b_i$ 存在时一定有解。

\`\`\`cpp
void solve(){
    int n;cin>>n;
    const ll INF=1e18;
    vector<ll>a(n+1),b(n+1);
    vector<__int128>w(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    for(int i=1;i<=n;i++) cin>>b[i];
    for(int i=1;i<=n;i++){
        if(a[i]>b[i]) w[i]=INF;
        else w[i]=1;
    }
    __int128 s=0;
    for(int i=1;i<=n;i++){
        s+=w[i]*a[i]-w[i]*b[i];
    }
    if(s>0){
        cout<<"Yes"<<endl;
        for(int i=1;i<=n;i++) cout<<(ll)w[i]<<' ';
        cout<<endl;
    }
    else cout<<"No"<<endl;
}
\`\`\`

## E - One Time Coupon

  
先默认都不使用优惠券这样总计可以获得 $n$张优惠券并消耗 $s=\\sum{a_i}$的代价

然后因为可以重复购买某件商品,设$ mn=\\min_{i=1}^n{a_i} $

然后按$b_i-a_i$ 排序后进行贪心操作,

使得某件商品从 $a_i$ 优惠到 $b_i$有两种方式:

- 选择最便宜的商品购置获得优惠券.
- 消耗已经获得的某张优惠券,并使得获得优惠券的位置不优惠(优惠后代价不优).

仅考虑 $i$,$j$位置，初始代价为 $a_i+a_j$,

使用方式1的产生代价为 $2mn+b_i+b_j$

使用方式2的产生代价为 $b_i+a_j$

因此只需要贪心比较 $a_j-b_j$与 $2mn$大小后操作一定最优

当 $a_i-b_i \\geq 2mn$ 时选用2操作，否则选用1操作.

\`\`\`cpp
void solve(){
    int n;cin>>n;
    multiset<ll>st;
    ll ans=0;
    vector<ll>a(n+1),b(n+1);
    ll mn=INF;
    for(int i=1;i<=n;i++) {
        cin>>a[i]>>b[i];
        ans+=a[i];
        mn=min(mn,a[i]);
        st.emplace(b[i]-a[i]);
    }
    int cnt=0;
    while(st.size()>=2&&ans+*st.begin()<ans){
        ll L=*st.begin(),R=*st.rbegin();
        if(R+mn*2<0) break;
        ans+=L;
        st.erase(st.find(L));
        st.erase(st.find(R));
    }
    while(!st.empty()){
        ll L=*st.begin();
        if(ans+L+mn<ans) ans+=L+mn;
        st.erase(st.find(L));
    }
    cout<<ans<<endl;
}
\`\`\`

## F - Increment All Divisors

  
设每个位置的最终状态值为$C$,初始状态值为 $A_i$,则每个位置需要的增量为 $B_i =C-A_i$。

根据倍数关系可以设 每个位置操作次数为 $x_i$,有$B_i= \\sum _{i \\mid j} x_j$ 成立,现在假定 $C$ 是已知常数,那么 $B_i$也是确定的，可以  
进行莫比乌斯反演(倍数容斥)得出

$$
B_i= \\sum _{i \\mid j,j=1}^n x_j
$$$$
x_i= \\sum _{i \\mid j}^n \\mu(j/i)B_j
$$$$
x_i= \\sum _{k=1}^{\\lfloor \\frac{n}{i} \\rfloor}\\mu(k)B_{ik}
$$$$
x_i= \\sum _{k=1}^{\\lfloor \\frac{n}{i} \\rfloor}\\mu(k)(C-A_{ik})
$$$$
x_i= C\\sum _{k=1}^{\\lfloor \\frac{n}{i} \\rfloor}\\mu(k)- \\sum _{k=1}^{\\lfloor \\frac{n}{i} \\rfloor}\\mu{(k)}A_{ik}
$$

要取得C的下界，枚举 $i$ ,设 $Q=\\sum _{k=1}^{\\lfloor \\frac{n}{i} \\rfloor}\\mu(k),P= \\sum _{k=1}^{\\lfloor \\frac{n}{i} \\rfloor}\\mu{(k)}A_{ik}$,

要满足$x_i \\geq 0$,对于每一个$i$,对应一个不等式按 $Q$ 的符号进行分类

- $Q>0$,使得上界增加,$R:=\\max(R,\\lceil \\frac{P}{Q} \\rceil)$
- $Q=0$,若 $P>0$ 无解.
- $Q<0$,$L:=\\min(L,\\lfloor \\frac{P}{Q} \\rfloor)$  
  最后判定 $L>R$则无解,否则输出 $L-a_1$(因为每次操作都会选中1位置).

\`\`\`cpp
const int N=5e5+5;
int mu[N];
ll pmu[N],a[N];
bool isp[N];
vector<int>p;
const ll INF=1e18;
void solve(){
    memset(isp,true,sizeof isp);
    isp[0]=isp[1]=false;
    mu[1]=1;
    int n;cin>>n;
    ll L=0,R=INF;
    for(int i=1;i<=n;i++) cin>>a[i],L=max(a[i],L);
    for(int i=2;i<=n;i++){
        if(isp[i]){
            mu[i]=-1;
            p.push_back(i);
        }
        for(int x:p){
            if(x*i>n) break;
            mu[i*x]=-mu[i];
            isp[i*x]=false;
            if(i%x==0) {
                mu[i*x]=0;
                break;
            }
        }
    }
    for(int i=1;i<=n;i++) pmu[i]=pmu[i-1]+mu[i];
    for(int i=1;i<=n;i++){
        ll del=0;
        for(int k=1;k<=n/i;k++) del+=a[i*k]*mu[k];
        ll Q=pmu[n/i],P=del;
        if(Q>0) L=max(L,(ll)ceill(1.0*P/Q));
        else if(Q==0){
            if(P>0){
                cout<<-1<<endl;
                return;
            }
        }
        else R=min(R,(ll)floorl(1.0*P/Q));
    }
    if(L>R) cout<<-1<<endl;
    else cout<<L-a[1]<<endl;
}
\`\`\`

方法二:由于每个 $B_i=C−A_i $都等于 $x_i$ 加上所有 $i$ 的真倍数的 $x$ 之和，如果我们从大到小处理下标  
$i$，当我们处理到 $i$ 时，所有满足 $j>i$ 且 $i \\mid j$ 的 $x_j$ 都已经“确定”，此时  
$B_i$ 中剩下的就只有 $x_i$ 一项。于是可以立即利用 $x_i \\geq 0$ 得到关于 C 的一个线性约束。对 $x_i$ 的线性式可以统一表示为：

$$
x_i=b_i·C+c_i
$$

初始时 $b_i=1,c_i=−A_i$，即 $x_i$ 尚未分离，$b_iC+c_i$ 代表的是当前的 $B_i$。随着处理更大的倍数，我们会从  
$B_i$ 中减去那些已确定的 $x_j$，从而更新 $b_i,c_i$ 最终它们将恰好表示 $x_i$。

\`\`\`cpp
#include <bits/stdc++.h>
using namespace std;
typedef long long ll;
const ll INF = 1e18;
int main() {
    cin.tie(0)->ios::sync_with_stdio(false);
    int n;cin>>n;
    vector<vector<int>> divs(n + 1);
    for (int i = 1; i <= n; i++) {
        for (int j = i; j <= n; j += i) {
            divs[j].push_back(i);
        }
    }
    vector<ll> a(n + 1), b(n + 1), c(n + 1);
    ll l = 1, r = INF;
    for (int i = 1; i <= n; i++) {
        cin >> a[i];
        c[i] = -a[i];
        b[i] = 1;
    }
    for (int i = n; i >= 1; i--){
        // 处理 x_i = b_i * C + c_i >= 0 的约束
        if (b[i] > 0) {
            if (c[i] < 0) {
                l = max(l, (-c[i] + b[i] - 1) / b[i]);// C >= ceil(-c[i] / b[i])
            }
        } 
        else if (b[i] == 0){
            if (c[i] < 0) {
                cout << -1 << '\\n';
                return 0;
            }
        } 
        else{ 
            r = min(r, c[i] / (-b[i]));// C <= floor(c[i] / (-b[i]))
        }// b[i] < 0
        for (int d : divs[i]) {
            if (d == i) continue;
            b[d] -= b[i];
            c[d] -= c[i];
        }// 从所有因子中消去 x_i
    }
    if (l > r) {
        cout << -1 << '\\n';
        return 0;
    }
    // 按最小 C = l 模拟操作，计算总次数
    ll ans = 0;
    for (int i = n; i >= 1; i--) {
        ll add = l - a[i];
        ans += add;
        for (int d : divs[i]) a[d] += add;
    }
    cout << ans << '\\n';
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc473",
    title: "AtCoder Beginner Contest 473",
    excerpt: "直接输出和 累加出现个数奇数的数之和 对于出现人数到达最大值的班级直接累加，如果次大值刚好是最大值大小 1,对于出现人数到达次大值的班级也进行累加 对搜索过",
    date: "2026-08-31",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `## A - Second Half Sum

直接输出和

\`\`\`cpp
void solve(){
    int n,x,s=0;cin>>n;
    for(int i=1;i<=n;i++){
        cin>>x;
        if(i>n/2) s+=x;
    }
    cout<<s<<endl;
}
\`\`\`

## B - Old Maid

累加出现个数奇数的数之和

\`\`\`cpp
void solve(){
    int n,x,s=0;cin>>n;
    vector<int>mp(105);
    for(int i=1;i<=n;i++){
        cin>>x;
        mp[x]^=1;
        if(mp[x]) s+=x;
        else s-=x;
    }   
    cout<<s<<endl;
}
\`\`\`

## C - Change Schools

对于出现人数到达最大值的班级直接累加，如果次大值刚好是最大值大小-1,对于出现人数到达次大值的班级也进行累加

\`\`\`cpp
void solve(){
    int n,k,m1=0,m2=0;
    cin>>n>>k;
    vector<ll>a(n+1);
    vector<ll>mp(k+1);
    for(int i=1;i<=n;i++) {
        cin>>a[i];
        mp[a[i]]++;
    }
    for(int i=1;i<=k;i++){
        if(m1<mp[i]){
            m2=m1;
            m1=mp[i];
        }
        else if(m2<mp[i]&&mp[i]!=m1){
            m2=mp[i];
        }
    }
    int ans=0;
    for(int i=1;i<=k;i++){
        if(mp[i]==m1) ans++;
        else if(mp[i]==m2&&m2+1==m1) ans++;
    }
    cout<<ans<<endl;
}
\`\`\`

## D - Coefficient Stair

对搜索过程进行限界剪枝,每一位都枚举当且下标的倍数,搜索过程中随着深度不断缩小上界,同时枚举到最后一位时候如果不是n的倍数,直接减去当前分支。

\`\`\`cpp
void solve(){
    int n,k;
    cin>>n>>k;
    vector<int>res;
    vector<vector<int>>ans;
    auto dfs=[&](auto &&dfs,int x,int mx) ->void {
        if(mx<0) return;
        if(x==n){
            if(mx%n==0){
                res.push_back(mx/n);
                ans.push_back(res);
                res.pop_back();
            }
            return;
        }
        for(int i=0;i<=mx/x;i++){
            res.push_back(i);
            dfs(dfs,x+1,mx-x*i);
            res.pop_back();
        }
    };
    dfs(dfs,1,k);
    for(auto &v:ans){
        for(int x:v){
            cout<<x<<' ';
        }
        cout<<endl;
    }
}
\`\`\`

## E - K-Divisible Subarrays

核心观察:

- 对于某种划分,只有那些区间和 模 k 意义下恒等 0 的区间会对答案产生影响
- 对于某个位置 $i$,以当前点为右端点的前缀和为 $s_i \\equiv x \\pmod k$ 时,只有那些左端点满足同样为 $s_{l-1} \\equiv x \\pmod k$ 的位置能够成功发生转移。又考虑要求最大值，肯定左端点越靠右侧的区间进行转移越优。

因此可以做线性dp,转移方程为 $dp_i= \\max(\\max _j^{i-1} {dp_j},dp_{k,s_k \\equiv s_i \\pmod k } +1)$

\`\`\`cpp
void solve(){
    int n,k;cin>>n>>k;
    vector<ll>dp(n+1);
    vector<ll>a(n+1),pre(n+1);
    for(int i=1;i<=n;i++) cin>>a[i],(pre[i]=pre[i-1]+a[i])%=k;
    map<ll,ll>las;
    las[0]=0;
    ll mx=0;
    for(int i=1;i<=n;i++){
        dp[i]=mx;
        if(las.count(pre[i])) dp[i]=max(dp[i],dp[las[pre[i]]]+1);
        mx=max(mx,dp[i]);
        las[pre[i]]=i;
    }
    cout<<dp[n]<<endl;
}
\`\`\`

## F - A/AB Insertion

核心观察:

- 当前子串中 \`A\` 的数量严格不小于 \`B\` 的数量则子串一定可以通过操作构建出
- 每次单点修改时,会对连续后缀的 \`A\` 数量 与 \`B\` 数量产生影响
- 每次区间询问时,只在乎区间内部 \`A\` 数量 与 \`B\` 数量相对差值

基于以上三点,固定 \`A\`权值为1,\`B\`权值为-1,然后维护前缀和的最小值。  
这样就转化为了查询区间内部前缀和的最小值与查询区间左侧位置前缀和的值的对比

考虑使用一个支持区间修改,区间最小值查询的数据结构维护,这里使用线段树

\`\`\`cpp
string s;
const int N=5e5+5;
const int INF=1e9;
int a[N];
struct Seg{
    struct S{
        int l,r;ll mn,laz;
    };
    vector<S>tre;
    #define lc (p<<1)
    #define rc (p<<1|1)
    Seg(){};
    Seg(int n){
        tre.resize(n<<2);
        build(0,n,1);
    }
    void pushup(int p){
        tre[p].mn=min(tre[lc].mn,tre[rc].mn);
    }
    void pushtag(int p,ll k){
        tre[p].mn+=k;
        tre[p].laz+=k;
    }
    void pushdown(int p){
        if(tre[p].laz==0) return;
        pushtag(lc,tre[p].laz);
        pushtag(rc,tre[p].laz);
        tre[p].laz=0;
    }
    void build(int l,int r,int p){
        int mid=l+r>>1;
        tre[p]=S{l,r,INF,0LL};
        if(l==r){
            tre[p].mn=a[l];
            return;
        }
        build(l,mid,lc);
        build(mid+1,r,rc);
        pushup(p);
    }
    void add(int l,int r,int k,int p){
        if(l>r) return;
        int mid=tre[p].l+tre[p].r>>1;
        if(tre[p].l>=l&&tre[p].r<=r){
            pushtag(p,k);
            return;
        }
        pushdown(p);
        if(l<=mid) add(l,r,k,lc);
        if(r>mid) add(l,r,k,rc);
        pushup(p);
    }
    ll qrymn(int l,int r,int p){
        if(l>r) return INF;
        int mid=tre[p].l+tre[p].r>>1;
        if(l<=tre[p].l&&tre[p].r<=r){
            return tre[p].mn;
        }
        ll mn=INF;
        pushdown(p);
        if(l<=mid) mn=min(mn,qrymn(l,r,lc));
        if(r>mid) mn=min(mn,qrymn(l,r,rc));
        return mn;
    }
};
void solve(){
    int n;cin>>n>>s;
    for(int i=0;i<n;i++) a[i+1]+=(s[i]=='A'),a[i+1]-=(s[i]=='B');//第i位置的mn值
    for(int i=0;i<n;i++) a[i+1]+=a[i];
    Seg S(n);
    int q,op,l,r,x;char c;
    cin>>q;
    while(q--){
        cin>>op;
        if(op==1){
            cin>>x>>c;
            if(c!=s[x-1]){
                s[x-1]=c;
                if(c=='A') S.add(x,n,2,1);
                else S.add(x,n,-2,1);
            }
        }
        else{
            cin>>l>>r;
            if(S.qrymn(l,r,1)>=S.qrymn(l-1,l-1,1)) cout<<"Yes"<<endl;
            else cout<<"No"<<endl;
        }
    }
}
\`\`\`

## G - Wipeout

核心观察:

- 最优操作下,对于一个位置最多翻两次。因此 $k>2n$ 时答案为 $0$
- 最终翻k次,等价于恰好存在 $k-n$ 个位置翻错
- 对于未知位置数量为 $i$ 个时,接下来翻对的概率为 $\\frac {1}{i}$,翻错的概率为$\\frac{i-1}{i}$.

最后的概率是把未知量从 $n$ 到 $1$ 局面连续递推而来,把每种局面看成一个2次多项式$\\frac {1}{i}+\\frac{i-1}{i}x$,则答案就是进行 $n$ 次多项式乘法后 $x^{n-k}$ 的系数,因为998244353是ntt友好模数，这里使用ntt算法求解

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll mod=998244353;
using poly=vector<ll>;
struct NTT {
    static const int MOD = 998244353;
    static const int G = 3;
    /*
    ntt友好模数 原根
    998244353 3
    469762049 3
    167772161 3
    1004535809 3
    754974721 11
    */
    static ll qpow(ll a, ll b) {
        ll res = 1;
        while (b) {
            if (b & 1) res = res * a % MOD;
            a = a * a % MOD;
            b >>= 1;
        }
        return res;
    }
    static void ntt(vector<ll>& a, bool invert) {
        int n = a.size();
        // 位逆序
        for (int i = 1, j = 0; i < n; i++) {
            int bit = n >> 1;
            while (j & bit) {
                j ^= bit;
                bit >>= 1;
            }
            j ^= bit;
            if (i < j) {
                swap(a[i], a[j]);
            }
        }
        // 蝴蝶操作
        for (int len = 2; len <= n; len <<= 1) {
            ll wlen = qpow(G, (MOD - 1) / len);
            if (invert) {
                wlen = qpow(wlen, MOD - 2);
            }
            for (int i = 0; i < n; i += len) {
                ll w = 1;
                for (int j = 0; j < len / 2; j++) {
                    ll u = a[i + j];
                    ll v = a[i + j + len / 2] * w % MOD;
                    ll x = u + v;
                    if (x >= MOD) x -= MOD;
                    ll y = u - v;
                    if (y < 0) y += MOD;
                    a[i + j] = x;
                    a[i + j + len / 2] = y;
                    w = w * wlen % MOD;
                }
            }
        }
        if (invert) {
            ll inv_n = qpow(n, MOD - 2);
            for (ll& x : a) {
                x = x * inv_n % MOD;
            }
        }
    }
    static vector<ll> multiply(vector<ll> a, vector<ll> b) {
        if (a.empty() || b.empty()) {
            return {};
        }
        // 小规模直接暴力卷积，常数更小
        if (min(a.size(), b.size()) <= 32) {
            vector<ll> c(a.size() + b.size() - 1);
            for (int i = 0; i < (int)a.size(); i++) {
                for (int j = 0; j < (int)b.size(); j++) {
                    c[i + j] = (c[i + j] + a[i] * b[j]) % MOD;
                }
            }
            return c;
        }
        int need = (int)a.size() + (int)b.size() - 1;
        int n = 1;
        while (n < need) {
            n <<= 1;
        }
        a.resize(n);
        b.resize(n);
        ntt(a, false);
        ntt(b, false);
        for (int i = 0; i < n; i++) {
            a[i] = a[i] * b[i] % MOD;
        }
        ntt(a, true);
        a.resize(need);
        return a;
    }
};
ll q_pow(ll x,ll y){
    ll s=1;
    while(y){
        if(y&1){
            s=s*x%mod;
        }
        x=x*x%mod;
        y>>=1;
    }
    return s;
}
void solve(){
    int n,k;
    cin>>n>>k;
    queue<poly>Q;
    for(int i=n;i>=1;i--){
        ll invi=q_pow(i,mod-2);
        Q.emplace(poly{invi,(i-1)*invi%mod});//0次项,1次项
    }
    while(Q.size()>=2){
        poly u=Q.front();
        Q.pop();
        poly v=Q.front();
        Q.pop();
        poly w=NTT::multiply(u,v);
        Q.emplace(w);
    }
    poly ans=Q.front();
    k-=n;
    if(k>n) cout<<0<<endl;
    else cout<<ans[k]<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    solve();
    return 0;
}
\`\`\``,
  },
  {
    slug: "cf-edu-190d",
    title: "Educational Codeforces Round 190 D. Good Schedule",
    excerpt: "[原题链接](https://codeforces.com/contest/2230/problem/D) 核心观察： 1.区间计数问题，如果存在单调性，可",
    date: "2026-05-19",
    category: "codeforces",
    tags: ["Codeforces", "题解"],
    math: true,
    body: `---

[原题链接](https://codeforces.com/contest/2230/problem/D)

### 解题思路

> 核心观察：  
> 1.区间计数问题，如果存在单调性，可以考虑固定左端点查询最大右端点或固定右端点查询最小左端点，这题显然可以固定左端点数合法右端点数量  
> 2.对于每个区间从区间内 $ {a_i=1} $ 的第一个位置开始，每个位置贪心跳到后一个比当前位置大 $1$ 的位置。因此可以记录一下后缀数组快速找到比当前大 $1$ 的最近位置，以及区间内第一个 $1$ 出现的位置  
> 3.以上做法还是可以卡到 $n^2$ ，考虑继续优化，发现从区间 端点 $l$ 跳到的最远位置是确定的，每个点能够跳到最远的位置只进行一次计算后就能反复调用。这可以通过倒序遍历预处理技巧或记忆化搜索技巧做到，算法也可以达到严格 $ O(n) $的复杂度。

### AC code

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll INF=1e17;
void solve(){
    int n;cin>>n;
    vector<ll>a(n+1);
    vector<ll>b(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    for(int i=1;i<=n;i++) cin>>b[i];
    vector<int>lasA(n+1,n+1),lasB(n+1,n+1);
    vector<int>las(n+2,n+1);
    vector<int>nxt(n+1,n+1);
    for(int i=n;i>=1;i--){
        lasA[a[i]]=i;
        lasB[b[i]]=i;
        if(a[i]+1<=n) nxt[i]=min(lasA[a[i]+1],lasB[a[i]+1]);
    }
    ll ans=0;
    vector<int>dp(n+2,-1);
    auto dfs=[&](auto &&dfs,int r) ->int {
        if(dp[r]!=-1) {
            return dp[r];
        }
        if(r>n||a[r]!=b[r]){
            return dp[r]=r;
        }
        return dp[r]=dfs(dfs,nxt[r]);
    };
    for(int i=n;i>=1;i--){       
        las[i]=las[i+1];
        if(a[i]==1||b[i]==1) las[i]=i;
        bool f=true;
        int r=i;
        while(true){
            if(f) {
                r=las[r];
                f=false;
            }
            else {
                r=dfs(dfs,r);
                break;
            }
            if(r>n||a[r]!=b[r]) break;
        }
        ans+=r-i;
    }
    cout<<ans<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\``,
  },
  {
    slug: "genfunc-1",
    title: "生成函数小学习(一)",
    excerpt: ",其生成函数是 的生成函数是 对于一个普通生成函数通常存在闭式, 如 常见生成函数的闭式如下: 1.常数序列 ： 闭式 ： 推导 ： $F(x) =xF(x",
    date: "2025-12-17",
    category: "math",
    tags: ["笔记", "数学", "生成函数"],
    math: true,
    body: `## 普通生成函数(OGF)

$F(x)=\\sum_{i=0}^{\\infty} {a_i x^i}=a_0+a_1x^1+a_2x^2+...a_nx^n$

### 例子:

$a={1,2,3}$,其生成函数是 $F(x)=1+2x+3x^2$  
$a={1,2,3...}$的生成函数是 $F(x)=\\sum_{i=0}^{\\infty} (i+1)x^i$

### 闭式:

对于一个普通生成函数通常存在闭式,  
如 $F(x)=\\sum_{i=0}^{\\infty} {x^i}=1+x^1+x^2+...x^n$

常见生成函数的闭式如下:  
**1.常数序列**：$a_i=K$  
***闭式***：$F(x)=\\dfrac{K}{1-x}(K \\in \\mathbb{Z})$  
***推导***：  
$F(x) =xF(x)+K \\\\
F(x)(1-x) =K \\\\
F(x) =\\dfrac{K}{1-x}$

**2.等比序列**：$a_i=r^ix^i$

***闭式***：$F(x)=\\dfrac{1}{1-rx}$

***推导***：  
$F(x)=\\sum _{i=0}^{\\infty} r^ix^i = 1 +rx+r^2x^2...+r^nx^n\\\\
F(x)=rxF(x)+1 \\\\
F(x)=\\dfrac{1}{1-rx}$

**3.等差序列**：$a_i=Ai+B (A,B \\in \\mathbb{Z})$

***闭式***:$F(x)=A·\\dfrac{x}{(1-x)^2}+B·\\dfrac{1}{1-x}$

***推导***：  
定义常数生成函数  
$F(x)_{0}=Ax+Ax^2+...Ax^n$  
对其求导后乘x  
$F'(x)_{0}x=Ax+2Ax^2+...nAx^{n}=F(x)
_1=A·\\dfrac{x}{(1-x)^2}$  
发现与等差序列生成函数前项相同  
然后对后项使用常数生成函数合式  
$F(x)_{2}=B·\\dfrac{1}{1-x} \\\\
F(x)=F(x)_{1}+F(x)_{2}=A·\\dfrac{x}{(1-x)^2}+B·\\dfrac{1}{1-x}$

**4.平方序列**：$a_i=i^2 $

***闭式***:$F(x)=\\sum_{i=0}^{\\infty} i^2x^i=\\dfrac{x(1+x)}{(1-x)^3}$

***推导***：  
$利用n^2=n(n-1)+n,拆分生成函数： \\\\
\\sum {i^2 x^i}=\\sum {i(i-1)x^i}+\\sum {ix^i}
=x^2·\\dfrac{d^2}{dx^2}(\\dfrac{1}{1-x})+\\dfrac{x}{(1-x)^2} =\\dfrac{x(1+x)}{(1-x)^3}\\\\$

**5.二项式序列**：$a_i=\\binom{n}{i}x^i (i \\leq k)$  
***闭式:***$F(x)=\\sum_{i=0}^n \\binom{n}{i} x^i =(1+x)^n$

***推导:***$F(x)=\\sum_{i=0}^n \\binom{n}{i}x^i=(1+x)^n$(基于二项式定理)

***扩展***:无穷项二项式系数(k为任意实数):$\\sum _{i=0}^{\\infty} \\binom{n}{i}x^i=(1+x)^n$(广义二项式定理)

***例***:n=-1时,$\\sum_{i=0}^{\\infty} \\binom{-1}{i} x^i=(1+x)^{-1}=\\dfrac{1}{1+x}$

**6.斐波那契数列**:

$$
\\left\\{
\\begin{aligned}
a_1 &= 1 \\\\
a_2 &= 2 \\\\
a_i &= a_{i-1} + a_{i-2}
\\end{aligned}
\\right.
$$

***闭式:***$F(x)=\\sum a_ix^i=\\frac{x}{1-x-x^2}$

***推导：***  
$\\sum_{i=2}^{\\infty} a_ix^i=\\sum_{i=2}^{\\infty}a_{i-1}x^i+\\sum_{i=2}^{\\infty}a_{i-2}x^i \\\\
F(x)-x-1=(F(x)x-1)+F(x)x^2 \\\\
F(x)=F(x)x+F(x)x^2+x \\\\
F(x)=\\frac{x}{1-x-x^2}$

**7.卡特兰数数列**：$a_0=1,a_i=\\sum_{j=0}^{i-1} a_j·a_{i-1-j}$  
***闭式***：  
$F(x)=\\sum_{i=0}^{∞} a_ix^i=\\frac{1-\\sqrt{1-4x}}{2x} $

***推导***：$F(x)={F(x)}^2x+1 $  
函数卷积是其生成函数的平方形式,且卡特兰首项为1,然后使用求根公式得出闭式解集，舍去负根即可

**8.多重集组合数**：$a_i= \\binom{i+k-1}{k-1}=\\binom{i+k-1}{i}$  
***闭式***：$F(x)=\\sum _{i=0}^\\infty\\binom{i+k-1}{k-1}x^n=\\frac{1}{(1-x)^k}$  
***推导***:基于广义二项式定理  
$F(x)=\\frac{1}{(1-x)^k}=\\sum _{i=0}^\\infty \\binom{-k}{i}x^i=\\sum _{i=0}^\\infty \\binom{i+k-1}{k-1}x^i$

### 应用:

**1.数列通项递推,求和等操作**  
***通项递推***：斐波那契数列  
已知其闭式:$F(x)=\\frac{x}{1-x-x^2}$

设$F(x)=\\frac{A}{1-\\alpha x}+\\frac{B}{1-\\beta x}$  
$x=A(1- \\beta x)+B(1-\\alpha x)$  
得到

$$
\\left\\{
\\begin{aligned}
A+B &= 0 \\\\
A \\beta+B \\alpha&=-1
\\end{aligned}
\\right.
$$

解得$A=\\frac{1}{\\sqrt5},B=-\\frac{1}{\\sqrt5}$  
$F(x)=\\frac{1}{\\sqrt{5}}(\\frac{1}{1-\\alpha x}-\\frac{1}{1-\\beta x})$  
然后利用几何级数将其展开成幂级数形式:  
$F(x)=\\frac{1}{\\sqrt 5}\\sum_{n=0}^\\infty(\\alpha^n-\\beta^n)x^n$  
故$a_n=\\frac{1}{\\sqrt 5}((\\frac{1+\\sqrt 5}{2})^n-(\\frac{1-\\sqrt 5}{2})^n)$.  
***前n项和***：  
平方序列求和  
1.构造其前n项和的生成函数：  
$S(x)=\\sum_{n=0}^x s_nx^n=\\frac{F(x)}{1-x}=\\frac{x(1+x)}{(1-x)^4}$  
2.把S(x)展开成形式幂级数：  
由广义二项式定理得：

$\\binom{-k}{i}= \\binom{i+k-1}{k-1}\\\\
S(x)=\\sum _{n=0}^\\infty(x+x^2) \\binom{n+3}{3}x^n\\\\
令t=n+2 ,t=n+1,得\\\\
则S(x)=\\sum_{t=2}^\\infty \\binom{t+1}{3}x^t+\\sum_{t=1}^\\infty \\binom{t+2}{3}x^{t}$

前n项和即为第n项的系数：  
也就是  
$s_n=\\binom{n+1}{3}+\\binom{n+2}{3}
=\\frac{(2n+1)(n+1)(n)}{6}$`,
  },
  {
    slug: "nc-121",
    title: "牛客周赛121",
    excerpt: "每n吨获得a点满意度，最后判定一下n顿是否大于b吨决定是否要减去c的满意度即可 由于食材只能存2天，对于每一天考虑优先使用前一天剩下的食材，如果前一天不够吃",
    date: "2025-12-07",
    category: "nowcoder",
    tags: ["牛客", "题解"],
    math: true,
    body: `## A.幽幽子想吃东西

> 每n吨获得a点满意度，最后判定一下n顿是否大于b吨决定是否要减去c的满意度即可

\`\`\`cpp
void solve(){
    int a,b,c,n;
    cin>>a>>b>>c>>n;
    int ans=n*a-(n<=b)*c;
    cout<<ans<<endl;
}
\`\`\`

## B.幽幽子想吃东西

> 由于食材只能存2天，对于每一天考虑优先使用前一天剩下的食材，如果前一天不够吃再使用当天食材，这样都不能满足就回答No即可.

\`\`\`cpp
void solve(){
    int n,x;
    cin>>n>>x;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    for(int i=1;i<=n;i++){
        if(i>=2&&a[i-1]>=x) continue;
        else if(i>=2){
            int cur=x-a[i-1];//当天还需要的食材
            if(a[i]<cur){
                cout<<"No"<<endl;
                return;
            }
            a[i]-=cur;
        }
        else if(i==1){
            if(a[i]<x){
                cout<<"No"<<endl;
                return;
            }
        }
    }
    cout<<"Yes"<<endl;
}
\`\`\`

## C.三妖精say subsequence ！！！

> 先拿桶记录一下每种字符在原序列中的个数，
>
> 暴力枚举前两种字符有几种选择，然后可以用所有字符数量减去前两种字符数量直接计算得出最后一种字符所有可能
>
> 最后答案就是 $\\sum_{i=0}^{26} mp_i \\times \\sum_{j=0,i\\neq j}^{26} mp_j \\times (n-mp_i-mp_j)$，其中 $mp_i$表示第 $i$ 种字符在原始串中出现次数，$n$表示原始串的长度

\`\`\`cpp
void solve(){
    int n;cin>>n;
    string s;cin>>s;
    vector<ll>mp(26);
    for(int i=1;i<=n;i++) mp[s[i-1]-'a']++;
 
    ll ans=0;
    for(int i=0;i<26;i++){
        for(int j=0;j<26;j++){
            if(i==j) continue;
            ans+=mp[i]*mp[j]%mod*(n-mp[i]-mp[j])%mod;
            ans%=mod;
        }
    }
    cout<<ans<<endl;
}
\`\`\`

## D.恋恋的01串大冒险

> 首先你可以注意到操作次数随最长存在天数变大而单调递增
>
> 可以$O(n)$预处理出一个数组记录存在$i$天至少需要几次操作
>
> 最后回答询问的时候再使用双指针$O(n)$或二分$O(n\\log n)$快速查找出至少需要几次操作存在$ i $天.

**Solve by binary search**

\`\`\`cpp
void solve(){
    int n,k;cin>>n>>k;
    string s;cin>>s;
    s="&"+s;
    int cnt=0,op=0;
    vector<int>ans(n+1);//大于等于i天至少需要几次操作
    //单调不减的一个操作序列,满足二分性质
    for(int i=1;i<=n;i++){
        if(s[i]=='0') cnt++;
        else if(s[i]=='1') cnt=0;
        if(cnt==k) {
            op++;
            cnt=0;
        }
        ans[i]=op;
    }
    for(int op=0;op<=n;op++){
        auto it=upper_bound(ans.begin(),ans.end(),op);
        cout<<prev(it)-ans.begin()<<' ';
    }
    cout<<endl;
}
\`\`\`

**solve by two-pointer**

\`\`\`cpp
void solve(){
    int n,k;cin>>n>>k;
    string s;cin>>s;
    s="&"+s;
    int cnt=0,op=0;
    vector<int>ans(n+1);//大于等于i天至少需要几次操作
    //单调不减的一个操作序列,满足二分性质
    for(int i=1;i<=n;i++){
        if(s[i]=='0') cnt++;
        else if(s[i]=='1') cnt=0;
        if(cnt==k) {
            op++;
            cnt=0;
        }
        ans[i]=op;
    }
    int res=0;
    for(int op=0;op<=n;op++){
        while(res<=n&&ans[res]<=op) res++;
        cout<<res-1<<' ';
    }
    cout<<endl;
}
\`\`\`

## E.the world

> 比较吃细节的小模拟题目
>
> 写的比较丑陋不建议学习
>
> 考虑到每个单元格有几种状态：
>
> 1.当前是奇数偶数秒访问单元格
>
> 2.单元格是否使用过时停操作
>
> 因此用一个三维数组$vis$标记每个单元格访问状态：第三维大小开0~4
>
> 分别标记状态：
>
> 0.没使用时停当前是偶数秒访问
>
> 1.没使用时停当前是奇数秒访问
>
> 2.使用过时停当前是偶数秒访问
>
> 3.使用过时停当前是奇数秒访问
>
> 当$vis$数组中某个状态被重复访问过后直接跳过即可
>
> 可以转移的有且仅有一下几种状态:
>
> 未使用过时停(或使用过时停)，下一秒是奇数，奇数不存在幽灵，考虑优先不使用时停
>
> 未使用过时停(或使用过时停)，下一秒是偶数，偶数不存在幽灵，考虑优先不使用时停
>
> 未使用过时停，下一秒是奇数，奇数秒存在幽灵，偶数秒不存在幽灵，使用时停进入下一个状态
>
> 未使用过时停，下一秒是奇数，偶数秒存在幽灵，奇数秒不存在幽灵，使用时停进入下一个状态
>
> 然后用朴素$bfs$暴力模拟状态转移即可

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
struct node{
    int x,y,t;
    int used;//当前是否已经使用了时停操作
};
void solve(){
    int n,m,k;cin>>n>>m>>k;
    set<pair<int,int>>even,odd;//存放幽灵，任意时刻不能触碰
    vector vis(n+1,vector<array<int,4>>(m+1));
    vector a(n+1,vector<int>(m+1));
    for(int i=1;i<=k;i++){
        int x1,y1,x2,y2;
        cin>>x1>>y1>>x2>>y2;
        odd.emplace(x1,y1);
        even.emplace(x2,y2);
    }
    queue<node>Q;
    Q.push({1,1,1,0});
    vis[1][1][1]=1;
    while(!Q.empty()){
        int x=Q.front().x;
        int y=Q.front().y;
        int t=Q.front().t;
        int used=Q.front().used;
        if(x==n&&y==m){
            cout<<t-1<<endl;
            return;
        }
        Q.pop();
        for(int i=0;i<4;i++){
            int fx=x,fy=y,ft=t+1;
            if(i==0) fx++;
            if(i==1) fx--;
            if(i==2) fy++;
            if(i==3) fy--;//枚举下一个状态
            if(fx<1||fx>n) continue;
            if(fy<1||fy>m) continue;
            if(used){
                if(vis[fx][fy][ft%2+2]) continue;
                if(odd.count({fx,fy})&&ft%2) continue;
                if(even.count({fx,fy})&&ft%2==0) continue;
                vis[fx][fy][ft%2+2]=1;
                Q.push({fx,fy,ft,used});
            }
            else{
                if(vis[fx][fy][ft%2]) continue;
                if(!odd.count({fx,fy})&&ft%2){
                    vis[fx][fy][ft%2]=1;
                    Q.push({fx,fy,ft,0});
                }
                if(!even.count({fx,fy})&&ft%2==0){
                    vis[fx][fy][ft%2]=1;
                    Q.push({fx,fy,ft,0});
                }
                if(vis[fx][fy][ft%2+2]) continue;
                if(odd.count({fx,fy})&&ft%2&&!even.count({fx,fy})) {
                    vis[fx][fy][ft%2+2]=1;
                    Q.push({fx,fy,ft,1});
                }
                if(even.count({fx,fy})&&ft%2==0&&!odd.count({fx,fy})) {
                    vis[fx][fy][ft%2+2]=1;
                    Q.push({fx,fy,ft,1});
                }
            }
        }
    }
    cout<<-1<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    solve();
    return 0;
}
\`\`\`

## F.永远亭的小游戏（续）

> 子序列之积是完全平方数，这是个很神秘的性质
>
> 稍加观察发现$a_i$的大小十分小，[0,100]范围内的素数个数仅有25个
>
> $a_i$的大小十分小，且[0,100]范围内的素数个数仅有25个
>
> 因此考虑使用唯一分解定理
>
> 一个完全平方数$x$表示为 $x=a_1^{p_1}·a_2^{p_2}...a_k^{p_k}$,当且仅当 幂次$p_1,p_2,...p_n$都是偶数才成立
>
> 由此题目转化为了求区间$[l,r]$中选若干个数，他们对25个素数的唯一分解定理结果的幂次之和为偶数$[p_1,p_2...p_n]$
>
> 由于只关心奇偶性，且幂次和的奇偶性取值只有两种[0,1],钦定0表示偶数，1表示奇数
>
> 考虑把每个数压成一个25位地二进制数，
>
> 每一位代表一个素数的幂次是奇数还是偶数，
>
> 就是询问区间[l,r]中是否存在若干个二进制数其异或和为0.
>
> 其实这等价于区间上找最小异或和，然后如果是 0,回答 $Yes$,否则回答 $No$
>
> 然后若干次询问$[l,r]$中最小异或和其实是前缀线性基可以完美实现的
>
> 因此力大砖飞地使用维护前缀线性基解决此题...
>
> [线性基的详细用法](https://oi-wiki.org/math/linear-algebra/basis/)

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
vector<int>p;
vector<char>isp;
vector<vector<int>>fac;
const int N=2e5+5;
const int INF=114514;
int mp[105];
void Init(int n){
    isp.assign(n,1);
    fac.resize(n);
    isp[0]=isp[1]=0;
    for(int i=2;i<n;i++){
        if(isp[i]) p.push_back(i);
        for(int j=i*2;j<n;j+=i) isp[j]=0;
    }
    int idx=0;
    for(int x:p){
        mp[x]=idx;
        idx++;
    }
}
struct PLB{
    int d[N][32];// 前缀线性基（32位整数）
    int pos[N][32];// 每个基底最后一次修改的位置（插入顺序）
    int cnt[N];// cnt[num]：插入第num个元素后，[1,num]的总元素个数（即num）
    int num;// 当前插入的元素个数（线性基版本号）
    const int INF = INT_MAX; // 无最小异或值时返回的INF（32位整数最大值）
    PLB(){
        memset(d, 0, sizeof(d));
        memset(pos, 0, sizeof(pos));
        memset(cnt, 0, sizeof(cnt));
        num = 0;
    }
    void clear(){
        memset(d, 0, sizeof(d));
        memset(pos, 0, sizeof(pos));
        memset(cnt, 0, sizeof(cnt));
        num = 0;
    }
    void add(int x){
        num++;
        for(int i=0; i<32; i++){
            d[num][i] = d[num-1][i];
            pos[num][i] = pos[num-1][i];
        }
        cnt[num] = cnt[num-1] + 1; 
        int P = num; 
        for(int i=31; i>=0; i--){
            if((x >> i) & 1){
                if(d[num][i]){
                    if(pos[num][i] < P){
                        swap(pos[num][i], P);
                        swap(d[num][i], x);
                    }
                    x ^= d[num][i];
                }
                else{
                    d[num][i] = x;
                    pos[num][i] = P;
                    break;
                }
            }
        }
    }
    int queryMax(int l, int r){
        int res = 0;
        for (int i=31; i>=0; i--){
            if(pos[r][i] >= l && (res ^ d[r][i]) > res){
                res ^= d[r][i];
            }
        }
        return res;
    }
    int queryMin(int l, int r) {
        int range_cnt = cnt[r] - cnt[l-1]; 
        if(range_cnt == 0) return INF; 
        int basis_size = 0;
        for(int i=0; i<32; i++){
            if(pos[r][i] >= l && d[r][i] != 0){
                basis_size++;
            }
        }
        if(basis_size < range_cnt){
            return 0;
        }
        for(int i=0; i<32; i++){
            if(pos[r][i] >= l && d[r][i] != 0){
                return d[r][i];
            }
        }
        return INF;
    }
};//搬来的前缀线性基板子...
void solve(){
    int n,q;cin>>n>>q;
    vector<int>a(n+1);
    vector<int>b(n+1);
    PLB lb;
    for(int i=1;i<=n;i++) {
        cin>>a[i];
        for(int j=2;j<=a[i]/j;j++){
            int cnt=0;
            while(a[i]%j==0){
                a[i]/=j;
                cnt++;
            }
            if(cnt%2) b[i]|=(1<<mp[j]);
        }
        if(a[i]>1) b[i]|=(1<<mp[a[i]]);
        lb.add(b[i]);
    }//压成一个25位的二进制数
    while(q--){
        int l,r;cin>>l>>r;
        if(lb.queryMin(l,r)) cout<<"No"<<endl;
        else cout<<"Yes"<<endl;
    }
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    Init(101);
    solve();
    return 0;
}
\`\`\`

F过的比E多感觉有点怪了...怎么大家都会xxj`,
  },
  {
    slug: "cf-pinely-5",
    title: "Pinely Round 5 (Div. 1 + Div. 2) A+B+C+D",
    excerpt: "[原题链接](https://codeforces.com/contest/2161/problem/A) 简单贪心模拟一下,能减则减 [原题链接](htt",
    date: "2025-11-01",
    category: "codeforces",
    tags: ["Codeforces", "题解"],
    math: true,
    body: `---

[原题链接](https://codeforces.com/contest/2161/problem/A)

### 解题思路

> 简单贪心模拟一下,能减则减

### AC code

\`\`\`cpp
void solve(){
    int r,x,d,n;
    cin>>r>>x>>d>>n;
    string s;
    cin>>s;
    s="&"+s;
    int ans=0;
    for(int i=1;i<=n;i++){
        if(r<x&&s[i]=='2') {
            ans++; 
            r-=d;
        }
        else if(s[i]=='1'){
            ans++; 
            r-=d;
        }
    }
    cout<<ans<<endl;
}
\`\`\`

# B.Make Connected

---

[原题链接](https://codeforces.com/contest/2161/problem/B)

### 解题思路

> 不存在连续三格黑色的，那么  
> 1.每个黑色的联通块每次只能走从上侧主对角线和主对角线 或 下侧主对角线和主对角线(副对角线也可)两种策略到达其他的连通块  
> 2.对于每个黑色块，维护四种行走方案，从主对角线上方走&副对角线上方走，主对角线下方走&副对角线上方走，主对角线下方走&副对角线上方走，  
> 观察四种方案是否存在一种可以走到其他所有黑色块，可以拿set维护  
> 复杂度大概是 $O(n^2\\lg {n})$

### AC code

\`\`\`cpp
void solve(){
    int n;cin>>n;
    vector<string>a(n+1,string(n+1,'.'));
    vector<string>vis(n+1,string(n+1,0));
    vector< set< pair<int,int> > >L(n<<2|1);
    vector< set< pair<int,int> > >R(n<<2|1);
    for(int i=1;i<=n;i++){
        for(int j=1;j<=n;j++){
            cin>>a[i][j];
        }
    }
    for(int i=1;i<=n;i++){
        for(int j=1;j<=n-2;j++){
            if(a[i][j]=='#'&&a[i][j+1]=='#'&&a[i][j+2]=='#'){
                cout<<"NO"<<endl;
                return;
            }
        }
    }
    for(int i=1;i<=n-2;i++){
        for(int j=1;j<=n;j++){
            if(a[i][j]=='#'&&a[i+1][j]=='#'&&a[i+2][j]=='#'){
                cout<<"NO"<<endl;
                return;
            }
        }
    }
    int cnt=0;
    for(int i=1;i<=n;i++){
        for(int j=1;j<=n;j++){
            if(a[i][j]=='#'){
                cnt++;
                L[i+j].emplace(i,j);
                R[i-j+n].emplace(i,j);
            }
        }
    }
    for(int i=1;i<=n;i++){
        for(int j=1;j<=n;j++){
            if(a[i][j]=='#'){
                set<pair<int,int>>Up,Left,Right,Down,All1,All2,All3,All4;
                for(auto &[x,y]:L[i+j]){
                    Up.emplace(x,y);
                    Left.emplace(x,y);
                    Right.emplace(x,y);
                    Down.emplace(x,y);
                }
                for(auto &[x,y]:R[i-j+n]){
                    Up.emplace(x,y);
                    Left.emplace(x,y);
                    Right.emplace(x,y);
                    Down.emplace(x,y);
                }
                for(auto &[x,y]:L[i+j+1]){
                    Up.emplace(x,y);
                }
                for(auto &[x,y]:L[i+j-1]){
                    Down.emplace(x,y);
                }
                for(auto &[x,y]:R[i-j+n+1]){
                    Right.emplace(x,y);
                }
                for(auto &[x,y]:R[i-j+n-1]){
                    Left.emplace(x,y);
                }
                for(auto &[x,y]:Up){
                    All1.emplace(x,y);
                    All3.emplace(x,y);
                }
                for(auto &[x,y]:Down){
                    All2.emplace(x,y);
                    All4.emplace(x,y);
                }
                for(auto &[x,y]:Left){
                    All1.emplace(x,y);
                    All2.emplace(x,y);
                }
                if(All1.size()==cnt||All2.size()==cnt) continue;
                for(auto &[x,y]:Right){
                    All3.emplace(x,y);
                    All4.emplace(x,y);
                }
                if(All3.size()==cnt||All4.size()==cnt) continue;
                cout<<"NO"<<endl;
                return;
            }
        }
    }
    cout<<"YES"<<endl;
}
\`\`\`

# C.Loyalty

---

[原题链接](https://codeforces.com/contest/2161/problem/C)

### 解题思路

> 观察忠诚度定义，发现可以把区间分成若干块，每一块产生贡献的是块内最后元素  
> 不难想到一种贪心的思路，尽可能产生大的贡献，把若干个最大的值最大的值放在块的最后  
> 然后维护每个最大值，贪心使其产生贡献丢掉前面若干个最小值。最后的答案就是可以产生贡献1的最大值之和。  
> 排序然后双指针维护大概就行了，这里代码为了方便采用了std::multiset.

### AC code

\`\`\`cpp
void solve(){
    int n;cin>>n;
    ll X;cin>>X;
    vector<ll>a(n+1);
    multiset<ll>Q;
    for(int i=1;i<=n;i++) cin>>a[i],Q.emplace(a[i]);
    ll sum=accumulate(a.begin()+1,a.end(),0LL);
    int cnt=0;
    vector<ll>ans;
    ll tmp=0;
    while(!Q.empty()){
        ll back=*Q.rbegin();
        Q.erase(Q.find(back));
        tmp+=back;
        while(!Q.empty()&&tmp/X<=cnt){
            int front=*Q.begin();
            tmp+=front;
            ans.push_back(front);
            Q.erase(Q.begin());
        }
        if(tmp/X>cnt) cnt=tmp/X;
        ans.push_back(back);
    }
    auto calc=[&](vector<ll>&ans) ->ll {
        ll res=0,tmp=0,cnt=0;
        for(int i=0;i<ans.size();i++){
            tmp+=ans[i];
            if(tmp/X>cnt){
                cnt=tmp/X;
                res+=ans[i];
            }
        }
        return res;
    };
    cout<<calc(ans)<<endl;
    for(int i=0;i<ans.size();i++) cout<<ans[i]<<' ';
    cout<<endl;
}
\`\`\`

# D.Locked Out

---

[原题链接](https://codeforces.com/contest/2161/problem/D)

### 解题思路

> 观察发现答案值域限定非常小，考虑从值域出发枚举，  
> 首先模板化的把删去最少元素转化为保留最多的元素  
> 然后从大到小开始枚举每个值域对应的下标，  
> 定义 $dp_i $为下标为 $i $的合法串的最大长度  
> 当前下标的dp值由  
> 当前元素前面所有比当前下标大的元素 以及  
> 当前元素后面比当前下标大至少2的元素 转移而来  
> 对于第2种 可以用一种延迟更新的Trick，  
> 而第1种直接询问[1,i-1]中最大dp值即可  
> 发现这样做暴力的话是 $O(n^2)$,拿线段树或树状数组优化一下可以变成 $O(n \\lg n)$

### AC code

\`\`\`cpp
struct BIT{
    #define lc (p<<1)
    #define rc (p<<1|1)
    struct Seg{
        int l,r;ll sum;
        Seg():l(0),r(0),sum(0LL){}
        Seg(int l,int r,ll sum):l(l),r(r),sum(sum){}
    };
    int n;
    vector<Seg>tre;
    BIT(int n):n(n){
        tre.resize(n<<2);
        build(1,n,1);
    }
    void pushup(int p){
        tre[p].sum=max(tre[lc].sum,tre[rc].sum);
    }
    void build(int l,int r,int p){
        tre[p]=Seg(l,r,0LL);
        if(l==r) return;
        int mid=l+r>>1;
        build(l,mid,lc);
        build(mid+1,r,rc);
        pushup(p);
    }
    void Upd(int x,ll k,int p){
        if(tre[p].l==tre[p].r){
            tre[p].sum=max(tre[p].sum,k);
            return;
        }
        int mid=tre[p].l+tre[p].r>>1;
        if(mid>=x) Upd(x,k,lc);
        if(mid<x) Upd(x,k,rc);
        pushup(p);
    }
    void Upd(int x,ll k){
        const int p=1;
        if(tre[p].l==tre[p].r){
            tre[p].sum=max(tre[p].sum,k);
            return;
        }
        int mid=tre[p].l+tre[p].r>>1;
        if(mid>=x) Upd(x,k,lc);
        if(mid<x) Upd(x,k,rc);
        pushup(p);
    }
    ll qry(int l,int r,int p){
        if(l<=tre[p].l&&tre[p].r<=r){
            return tre[p].sum;
        }
        int mid=tre[p].l+tre[p].r>>1;
        ll ans=0;
        if(mid>=l) ans=max(ans,qry(l,r,lc));
        if(mid<r) ans=max(ans,qry(l,r,rc));
        return ans; 
    }
    ll qry(int l,int r){
        const int p=1;
        if(l<=tre[p].l&&tre[p].r<=r){
            return tre[p].sum;
        }
        int mid=tre[p].l+tre[p].r>>1;
        ll ans=0;
        if(mid>=l) ans=max(ans,qry(l,r,lc));
        if(mid<r) ans=max(ans,qry(l,r,rc));
        return ans; 
    }
};
void solve(){
    int n;cin>>n;
    vector<int>a(n+1);
    vector<vector<int>>p(n+1);
    for(int i=1;i<=n;i++) {
        cin>>a[i];
        p[a[i]].push_back(i);
    }
    BIT S(n+1);
    for(int x=n;x>=1;x--){
        ll res=S.qry(0,n+1);//全局最大值
        for(int i:p[x]){
            int Len=S.qry(0,i);
            S.Upd(i,Len+1);
        }
        if(res>0) S.Upd(0,res);//延迟更新全局最大值
    }
    cout<<n-S.qry(0,n+1)<<endl;
}
\`\`\`

附上超时的BF代码便于理解

\`\`\`cpp
void solve() {
    int n;
    cin >> n;
    vector<vector<int>> vec(n+1);
    for (int i = 0; i < n; ++i) {
        int val;
        cin >> val;
        vec[val].push_back(i);
    }
    vector<int> max_vals(n + 1);
    for (int v_idx = n; v_idx >= 1; --v_idx) {
        int res = 0;
        for (int val : max_vals) res = max(res, val);
        for (int i : vec[v_idx]) {
            int prev_max = 0;
            for (int j = 0; j <= i; ++j) {
                 prev_max = max(prev_max, max_vals[j]);
            }
            max_vals[i ] = 1 + prev_max;
        }
        if (res > 0) {
             max_vals[0] = max(max_vals[0], res);
        }
    }
    int lgs_length = 0;
    for (int val : max_vals) {
        lgs_length = max(lgs_length, val);
    }
    cout << n - lgs_length << "\\n";
}
\`\`\``,
  },
  {
    slug: "nc-autumn-2025-2",
    title: "牛客2025秋季算法编程训练联赛2-(基础组&提升组）",
    excerpt: "[原题链接](https://ac.nowcoder.com/acm/contest/118653/A) 尽可能多的使牛牛获胜，那么出石头，剪刀，布三种都取",
    date: "2025-10-24",
    category: "nowcoder",
    tags: ["牛客", "题解"],
    math: true,
    body: `---

[原题链接](https://ac.nowcoder.com/acm/contest/118653/A)

### 解题思路

> 尽可能多的使牛牛获胜，那么出石头，剪刀，布三种都取获胜的最大可能，对于石头：牛牛出的石头数量与牛可乐出的剪刀数量，剪刀和布亦然  
> note:注意c++开 long long

### AC code

\`\`\`cpp
void solve(){
    ll a,b,c;
    ll x,y,z;
    cin>>a>>b>>c;
    cin>>x>>y>>z;
    cout<<min(a,y)+min(b,z)+min(c,x)<<endl;
}
\`\`\`

# B.排数字

---

[原题链接](https://ac.nowcoder.com/acm/contest/118653/B)

### 解题思路

> 贪心的数字串中的616全部提出来，然后以61616...的顺序排下去，发现答案是 min((6的数量-1),1的数量)。

### AC code

\`\`\`cpp
void solve(){
    int n;cin>>n;
    string s;cin>>s;
    vector<int>mp(10);
    for(char c:s) mp[c-'0']++;
    cout<<max(min(mp[6]-1,mp[1]),0)<<endl;
}
\`\`\`

# C.判正误

---

[原题链接](https://ac.nowcoder.com/acm/contest/118653/C)

### 解题思路

> 快速幂，没啥好说的，对于单一模数冲突概率很大，本题需要采用多模技术，但是题主赛时单模1234567891水过去了  
> Note:快速幂需要处理负数幂不方便，要先把所有数归一化为0~mod-1内的数 ,o^o

### AC code

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll mod=1234567891LL;
vector<ll>Mod={998244353,2,3,5,11,13,1234567891LL};
ll q_pow(ll a,ll b,ll mod){
    a=(a%mod+mod)%mod;
    ll s=1;
    while(b){
        if(b&1){
            s=s*a%mod;
        }
        b>>=1;
        a=a*a%mod;
    }
    return s;
}
void solve(){
    ll a,b,c,d,e,f,g;
    cin>>a>>b>>c>>d>>e>>f>>g;
    bool F=true;
    for(ll mod:Mod){
        ll s1=q_pow(a,d,mod),s2=q_pow(b,e,mod),s3=q_pow(c,f,mod);
        ll s=((s1+s2)%mod+s3)%mod;
        F&=(s==(g%mod+mod)%mod);
    }
    if(F) cout<<"Yes"<<endl;
    else cout<<"No"<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\`

# D.数三角

---

[原题链接](https://ac.nowcoder.com/acm/contest/118653/D)

### 解题思路

> 暴力枚举三个点 然后用向量叉积判定是否共线，再根据余弦定理或者向量点积判定是否存在钝角。

### AC code

\`\`\`cpp
void solve(){
    int n;cin>>n;
    vector< pair<int,int> >res(n+1);
    for(int i=1;i<=n;i++) cin>>res[i].first>>res[i].second;
    auto dis=[&](ll x,ll y) ->ll { return 1LL*x*x+1LL*y*y;};
    auto judge=[&](pair<int,int>a,pair<int,int>b,pair<int,int>c) ->bool {
        pair<int,int>w={b.first-a.first,b.second-a.second};
        pair<int,int>t={c.first-a.first,c.second-a.second};
        return 1LL*w.first*t.second!=1LL*w.second*t.first;
    };
    ll ans=0;
    for(int i=1;i<=n;i++){
        for(int j=i+1;j<=n;j++){
            for(int k=j+1;k<=n;k++){
                if(!judge(res[i],res[j],res[k])) continue;//不共线的判定
                ll a=dis(res[i].first-res[j].first,res[i].second-res[j].second);
                ll b=dis(res[i].first-res[k].first,res[i].second-res[k].second);
                ll c=dis(res[k].first-res[j].first,res[k].second-res[j].second);
                ans+=(a+b<c);
                ans+=(b+c<a);
                ans+=(a+c<b);
            }
        }
    }
    cout<<ans<<endl;
}
\`\`\`

# E.做计数

---

[原题链接](https://ac.nowcoder.com/acm/contest/118653/E)

### 解题思路

> $$
\\sqrt i + \\sqrt j=\\sqrt k
$$$$
i+j+2\\sqrt {i \\times j} = k
$$
>
> 而要满足这个等式存在两个条件：  
> 1.$i \\times j \\leq n$  
> 2.\${i \\times j}$ 是一个完全平方数  
> 那么就转化为了求解小于等于 n 范围内的完全平方数配对数了，暴力枚举平方数即可，复杂度$ O{(\\sqrt n \\times \\sqrt n)}$  
> note:看到根号你忍得住不平方也是神人了！  
> bonus:本题可以通过筛做到更快

### AC code

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
vector<int>p;
void Init(int n){
    for(int i=1;i<=n/i;i++){
        p.push_back(i*i);
    }
}
void solve(){
    ll n;cin>>n;
    int ans=0;
    for(auto &x:p){
        for(int i=1;i<=x/i;i++){
            if(x>n) break;
            if(x%i==0){
                ans+=(x/i!=i)*2+(x/i==i);
            }
        }
    }
    cout<<ans<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    Init(4e7+5);
    solve();
    return 0;
}
\`\`\`

# F.拿物品

---

[原题链接](https://ac.nowcoder.com/acm/contest/118653/F)

### 解题思路

> 简单博弈，考虑他们在争夺什么？在保证自己获得的得分比对手获得的得分大，拿走第 i 个位置的物品可以使 对手 永远 无法获得 $b_i$ 的价值，并且自己一定可以获得 $a_i$,按照 $a_i+b_i$排序后顺序贪心取得即为答案

### AC code

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
struct node{
    int x,y,idx;
};
void solve(){
    int n;cin>>n;
    vector<int>a(n+1);
    vector<int>b(n+1);
    vector< node >res(n+1);
    for(int i=1;i<=n;i++) cin>>a[i],res[i].x=a[i],res[i].idx=i;
    for(int i=1;i<=n;i++) cin>>b[i],res[i].y=b[i];
    sort(res.begin()+1,res.end(),[&](node w,node t){
        return w.x+w.y>t.x+t.y;
    });
    queue<int>Q;
    for(int i=1;i<=n;i++) Q.push(res[i].idx);
    vector<int>ans1,ans2;
    bool cur=0;
    while(!Q.empty()){
        cur^=1;
        int u=Q.front();
        Q.pop();
        (cur)?(ans1.push_back(u)):(ans2.push_back(u));
    }
    for(auto &x:ans1) cout<<x<<' ';
    cout<<endl;
    for(auto &x:ans2) cout<<x<<' ';
    cout<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    solve();
    return 0;
}
\`\`\`

# C.算概率

---

[原题链接](https://ac.nowcoder.com/acm/contest/119774/C)

### 解题思路

> 简单概率dp，考虑前 i 个位置时 答对了 j 个 题目概率由 考虑前 i-1 个位置 答对了 j-1个题目或 j 个题目转移而来  
> note:感觉应该swap(基础场C,提高场C)

### AC code

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const int mod=1e9+7;
ll q_pow(ll a,ll b){
    ll s=1;
    while(b){
        if(b&1){
            s=s*a%mod;
        }
        a=a*a%mod;
        b>>=1;
    }
    return s;
}
void solve(){
    int n;cin>>n;
    vector<int>a(n+1);
    vector<ll>p(n+1);
    p[0]=1;
    for(int i=1;i<=n;i++) cin>>a[i];
    for(int i=1;i<=n;i++){
        vector<ll>nxtp(n+1);
        nxtp[0]=p[0]*(1-a[i]+mod)%mod;
        for(int j=1;j<=i;j++){
            nxtp[j]=(p[j-1]*a[i]%mod+p[j]*(1-a[i]+mod)%mod)%mod;
        }
        p=nxtp;
    }
    for(int i=0;i<=n;i++) cout<<p[i]<<' ';
    cout<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    solve();
    return 0;
}
\`\`\`

# D.施魔法

---

[原题链接](https://ac.nowcoder.com/acm/contest/119774/D)

### 解题思路

> 很容易注意到排序后可以使用区间 dp，前 i 个位置最少消耗魔力 由比 i 小的位置转移过来，具体方程为 $dp_i= \\min_{j=0,i-j>=k}^{i-1} {(dp_j+a_i-a_{j+1},dp_i)} $,朴素枚举显然时 $O(n^2)$ 的,在仔细注意一下发现把 $dp_j-a_{j+1}$ 这个东西看成整个整体，每次枚举前缀最值，最后就可以得到一个 $O(n)$的正解了

### AC code

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
void solve(){
    int n,k;cin>>n>>k;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    vector<ll>dp(n+1,INT_MAX);
    dp[0]=0;
    sort(a.begin()+1,a.end());
    ll minl=INT_MAX;
    for(int i=1;i<=n;i++){
        if(i>=k) minl=min(minl,dp[i-k]-a[i-k+1]);
        dp[i]=min(dp[i],minl+a[i]);
    }
    cout<<dp[n]<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    solve();
    return 0;
}
\`\`\`

# E.建通道

---

[原题链接](https://ac.nowcoder.com/acm/contest/119774/E)

### 解题思路

> 位运算优先考虑拆位，发现如果存在某一位点权在序列中至少有一个数与他不同，那么我们可以把，记这一位为 i，  
> 那么我们把所有 第 i 为1的数字与某个第 i 位为0 的数字 相连，  
> 再把所有第 i 为 0 的数字与某个第 i 位 为 1 的数字相连，发现相连后一定一颗生成树，那么就有一个贪心的思路，从小到大枚举 发现第一位序列中有一位数与其不同时，就产生 1<<i*(n-1)的代价，可以证明这样代价一定最小，注意去重，因为 如果两个数相同连接他们产生的 lobit 显然是 0.

### AC code

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
void solve(){
    int n;
    cin>>n;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    sort(a.begin()+1,a.end());
    a.erase(unique(a.begin()+1,a.end()),a.end());
    n=a.size()-1;
    for(int j=0;j<=31;j++){
        bool bit=(a[1]>>j&1);
        for(int i=2;i<=n;i++){
            if(bit^(a[i]>>j&1)) {
                cout<<(1LL<<j)*(n-1)<<endl;
                return;
            }
        }
    }
    cout<<0<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    solve();
    return 0;
}
\`\`\`

# F.求函数

---

[原题链接](https://ac.nowcoder.com/acm/contest/119774/F)

### 解题思路

> 区间线段信息合并类题目，可以考虑线段树，发现其由一颗单点更新的线段树可以解决，考虑如何由子节点更新父节点  
> 发现分别维护 k 与 b 即可  
> 由子节点上传信息时  
> 1.$parent.k=lchild.k \\times rchild.k$  
> 2.$parent.b=lchild.b \\times rchild.k+rchild.b$  
> 最后输出 k与 b之和即可  
> note:注意取模和开 long long

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
#define lc (p<<1)
#define rc (p<<1|1)
typedef long long ll;
const int mod=1e9+7;
struct Seg{
    struct S{
        int l,r;
        ll k,b;
    };
    int n;
    vector<S>tre;
    Seg(int n):n(n){
        tre.resize(n<<2);
        build(1,n,1);
    }
    pair<ll,ll> merge(pair<ll,ll>x,pair<ll,ll>y){
        return pair<ll,ll>{x.first*y.first%mod,(y.first*x.second%mod+y.second)%mod};
    }
    void pushup(int p){
        tre[p].k=tre[lc].k*tre[rc].k%mod;
        tre[p].b=(tre[rc].k*tre[lc].b%mod+tre[rc].b)%mod;
    }
    void build(int l,int r,int p){
        tre[p]={l,r,0,0};
        if(l==r) return;
        int mid=l+r>>1;
        build(l,mid,lc);
        build(mid+1,r,rc);
        pushup(p);
    }
    void upd(int idx,pair<ll,ll>k,int p=1){
        if(tre[p].l==tre[p].r){
            tre[p].k=k.first%mod;
            tre[p].b=k.second%mod;
            return;
        }
        int mid=tre[p].l+tre[p].r>>1;
        if(mid>=idx) upd(idx,k,lc);
        if(mid<idx) upd(idx,k,rc);
        pushup(p);
    }
    pair<ll,ll> qry(int l,int r,int p=1){
        if(l<=tre[p].l&&r>=tre[p].r){
            return {tre[p].k,tre[p].b};
        }
        pair<ll,ll>L={1,0};
        pair<ll,ll>R={1,0};
        int mid=tre[p].l+tre[p].r>>1;
        if(mid>=l) L=qry(l,r,lc);
        if(mid<r) R=qry(l,r,rc);
        return merge(L,R);
    }   
};
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,m;cin>>n>>m;
    vector< pair<ll,ll> >res(n);
    Seg S(n);
    for(auto &[x,y]:res) cin>>x;
    for(auto &[x,y]:res) cin>>y;
    for(int i=0;i<n;i++) S.upd(i+1,res[i]);
    while(m--){
        int op,idx;
        ll k,b;
        cin>>op;
        if(op==1){
            cin>>idx>>k>>b;
            S.upd(idx,pair<ll,ll>{k,b});
        }
        else {
            cin>>k>>b;
            pair<ll,ll>w=S.qry(k,b);
            cout<<(w.first+w.second)%mod<<endl;
        }
    }
    return 0;
}
\`\`\``,
  },
  {
    slug: "cf-2132e",
    title: "CF 2132 E. Arithmetics Competition",
    excerpt: "原题链接 在算术比赛中，参赛者需要用手中的纸牌算出尽可能高的总和。在 \"fst ezik \"队中，瓦迪姆有 张数字为 的牌，科斯佳有 张数字为 的牌。在每一",
    date: "2025-10-23",
    category: "codeforces",
    tags: ["Codeforces", "题解"],
    math: true,
    body: `---

原题链接

### 题意简述

> 在算术比赛中，参赛者需要用手中的纸牌算出尽可能高的总和。在 "fst_ezik "队中，瓦迪姆有 $n$ 张数字为 $a_i$ 的牌，科斯佳有 $m$ 张数字为 $b_i$ 的牌。在每一轮 $q$ 比赛中，他们都想获胜，但这次的比赛规则与往常略有不同。  
> 在每一轮比赛中，参赛者都会得到三个数字 $x_i$ 、$y_i$ 和 $z_i$ 。" fst_ezik "队必须从他们所有的牌中准确地选出 $z_i$ 张牌，但是瓦迪姆从他的牌组中选出的牌不能超过 $x_i$ 张，科斯佳从他的牌组中选出的牌不能超过 $y_i$ 张。请帮助他们找出$q$ 轮的最高和。

### 解题思路

> 两个序列中选择k个最大值，但是序列a选择数量不超过 x，序列b中选择数量不超过y，  
> solve1.考虑把 a 从小到大排序，把 b 从大到小排序，构造一个凸函数，但是由于区间是非严格的凸性，三分法时取前缀和区间选取范围卡到 r-l>=6  
> solve2:把 a 从小到大排序，把 b 从小到大排序，然后合并 a 与 b 中元素到 c 从小到大排序，观察 c 中前 k位 元素 选取的a数量是否满足 a<=x ,不满足则输出 a 中前 x 大之和 与 b 中 前 k-x 大 之和相加 ， 选取的b数量是否满足 b<=y ,不满足则输出 b 中前 y 大之和 与 a 中 前 k-y 大 之和相加 ，如果都满足，直接输出合并区间中前 k 大的数即可.

### AC code(三分)

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
void solve(){
    int n,m,q;cin>>n>>m>>q;
    vector<ll>a(n+m+1);
    for(int i=1;i<=n+m;i++) cin>>a[i];
    sort(a.begin()+1,a.begin()+1+n);
    sort(a.begin()+1+n,a.end(),greater<ll>());
    vector<ll>pre(n+m+1);
    for(int i=1;i<=n+m;i++) pre[i]=pre[i-1]+a[i];
    auto f=[&](int mid,int k) ->ll {
        if(mid<k) return -INT_MAX;
        return pre[mid]-pre[mid-k];
    };
    while(q--){
        int x,y,z;cin>>x>>y>>z;
        int l=n-x+z,r=n+y;
        while(r-l>=6){
            int mid1=l+(r-l)/3;
            int mid2=r-(r-l)/3;
            if(f(mid1,z)<f(mid2,z)) l=mid1;
            else r=mid2;
        }
        ll ans=0;
        for(int i=l;i<=r;i++) ans=max(ans,f(i,z));
        cout<<ans<<endl;
    }

}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\`

### AC code

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
void solve(){
    int n,m,q;cin>>n>>m>>q;
    vector<ll>a(n+1),b(m+1);
    vector<pair<int,int>>c(n+m+1);
    vector<ll>pre(n+m+1);
    for(int i=1;i<=n;i++) cin>>a[i],c[i].first=a[i],c[i].second=1;
    for(int i=1;i<=m;i++) cin>>b[i],c[i+n].first=b[i];
    sort(a.begin()+1,a.end(),greater<ll>());
    sort(b.begin()+1,b.end(),greater<ll>());
    sort(c.begin()+1,c.end(),greater< pair<ll,int> >());
    for(int i=1;i<=n;i++) a[i]+=a[i-1];
    for(int i=1;i<=m;i++) b[i]+=b[i-1];
    for(int i=1;i<=n+m;i++) c[i].second+=c[i-1].second;
    while(q--){
        int x,y,z;
        cin>>x>>y>>z;
        int numa=c[z].second;
        int numb=z-numa;    
        if(numa>x) cout<<a[x]+b[z-x]<<endl;
        else if(numb>y) cout<<a[z-y]+b[y]<<endl;
        else cout<<a[numa]+b[numb]<<endl;
    }
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\``,
  },
  {
    slug: "cf-359d",
    title: "CF 359D. Pair of Numbers",
    excerpt: "[原题链接](https://codeforces.com/problemset/problem/359/D) 西蒙有一个数组 ，由 n 个正整数组成。今天",
    date: "2025-10-18",
    category: "codeforces",
    tags: ["Codeforces", "题解"],
    math: true,
    body: `---

[原题链接](https://codeforces.com/problemset/problem/359/D)

### 题意简述

> 西蒙有一个数组 $a_1, a_2, ..., a_n$ ，由 n 个正整数组成。今天，西蒙要求你找出一对整数 $l, r (1 \\leq l \\leq r \\leq n) $，使得下列条件成立：  
> 有整数 $j ( l \\leq j \\leq r )$，使得所有整数 $a_l, a_{l + 1}, ..., a_r$ 都能被 aj 整除；  
> 值$ r - l $在条件 1 为真的所有数对中取最大值；  
> 帮助西蒙，找出所需的一对数 $(l, r)$ 。如果有多个所需的数对，请找出所有数对

### 解题思路

> 满足一个数能被所有数整除，那么这个数一定是这些数的公因数，同时满足 $\\gcd_{i=l}^r a_i= \\min_{i=l}^r a_i$,观察发现  
> 1.对于包含某个数的区间连续gcd后等于这个数，这样的区间大小满足单调性  
> 2.如果贪心的枚举每个作为区间左端点，那么 二分复杂度时$\\mathcal{O}(n \\times n\\times \\log n)$的，所以我们要设法加速某个过程.  
> 3.对于区间连续gcd操作，考虑使用朴素线段树或st表维护，使得查询从 $\\mathcal{O}(n)$ 降为 $\\mathcal{O}(1)$  
> 总体复杂度 $\\mathcal{O}(n  \\times \\log n)$

### AC code(st 表)

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
#define dbg(...) cout<<"usedchang"<<endl
struct ST_gcd{
    vector< vector<ll> >a;
    int n,len;
    ST_gcd(int n,vector<ll>&v):n(n),len(__lg(n)){
        a=vector<vector<ll>>(len+1,vector<ll>(n+1));
        build(v);
    }
    void build(vector<ll>&v){
        for(int i=1;i<=n;i++) a[0][i]=v[i];
        for(int i=1;i<=len;i++){
            for(int j=1;j<=n-(1<<i)+1;j++){
                a[i][j]=gcd(a[i-1][j],a[i-1][j+(1<<i-1)]);
            }
        }
    }
    ll qry(int l,int r){
        int len=__lg(r-l+1);
        return gcd(a[len][l],a[len][r-(1<<len)+1]);
    }
};
void solve(){
    int n;cin>>n;
    vector<ll>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    ST_gcd G(n,a);
    auto isok=[&](int op,int l,int r) ->bool {
        if(op==1) return G.qry(l,r)==a[l];
        return G.qry(l,r)==a[r];
    };
    int maxl=0;
    vector< pair<int,int> >ans;
    for(int i=1;i<=n;i++){
        int l=i,r=n;
        while(l<=r){
            int mid=l+r>>1;
            if(isok(1,i,mid)) l=mid+1;
            else r=mid-1;
        }
        int R=l-1;
        l=1,r=i;
        while(l<=r){
            int mid=l+r>>1;
            if(isok(2,mid,i)) r=mid-1;
            else l=mid+1;
        }
        int L=l;
        if(R-L>=maxl){
            maxl=R-L;
            ans.push_back({L,maxl});
        }
        i=R;
    }
    vector<int>res;
    for(int i=0;i<ans.size();i++){
        if(ans[i].second==maxl) res.push_back(ans[i].first);
    }
    cout<<res.size()<<' '<<maxl<<endl;
    for(auto &p:res) cout<<p<<' ';
    cout<<endl; 
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    solve();
    return 0;
}
\`\`\`

### AC code(线段树上二分)

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
#define lc (p<<1)
#define rc (p<<1|1)
typedef long long ll;
const int N=3e5+5;
int n;
struct Seg{
    int l,r,val;
}tre[N<<2];
int a[N<<2];
void pushup(int p){
    tre[p].val=gcd(tre[lc].val,tre[rc].val);
}
void build(int l=1,int r=n,int p=1){
    tre[p]={l,r,0};
    if(l==r){
        tre[p].val=a[l];
        return;
    }
    int mid=l+r>>1;
    build(l,mid,lc);
    build(mid+1,r,rc);
    pushup(p);
}
ll qry(int l=1,int r=n,int p=1){
    if(l<=tre[p].l&&tre[p].r<=r){
        return tre[p].val;
    }
    ll ans=0;
    int mid=tre[p].l+tre[p].r>>1;
    if(l<=mid) ans=gcd(ans,qry(l,r,lc));
    if(mid<r) ans=gcd(ans,qry(l,r,rc));
    return ans;
}
ll find_R(int p,int ql,ll G){
    if(tre[p].r<ql) return ql;
    if(tre[p].l>=ql&&gcd(G,tre[p].val)==a[ql]){
        return tre[p].r;
    }
    if(tre[p].l==tre[p].r) return tre[p].l-1;
    int res=find_R(lc,ql,G);
    if(res<tre[lc].r) return res;
    return find_R(rc,ql,G);
}
ll find_L(int p,int qr,ll G){
    if(tre[p].l>qr) return qr;
    if(tre[p].r<=qr&&gcd(G,tre[p].val)==a[qr]){
        return tre[p].l;
    }
    if(tre[p].l==tre[p].r) return tre[p].l+1;
    int res=find_L(rc,qr,G);
    if(res>tre[rc].l) return res;
    return find_L(lc,qr,G);
}
void solve(){
    cin>>n;
    for(int i=1;i<=n;i++) cin>>a[i];
    build();
    int maxl=0;
    vector<int>res;
    for(int i=1;i<=n;){
        int R=find_R(1,i,a[i]);
        int L=find_L(1,i,a[i]);
        if(R-L>maxl){
            maxl=R-L;
            res.clear();
            res.push_back(L);
        }
        else if(R-L==maxl&&R-L>=0) res.push_back(L);
        i=R+1;
    }
    sort(res.begin(),res.end());
    cout<<res.size()<<" "<<maxl<<endl;
    for(auto &p:res) cout<<p<<' ';
    cout<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    solve();
    return 0;
}
\`\`\``,
  },
  {
    slug: "cf-2135a",
    title: "CF 2135A Against the Difference",
    excerpt: "[原题链接](https://codeforces.com/contest/2135/problem/A) 我们定义块是指数组中所有元素的长度都等于数组长度",
    date: "2025-10-15",
    category: "codeforces",
    tags: ["Codeforces", "题解"],
    math: true,
    body: `---

[原题链接](https://codeforces.com/contest/2135/problem/A)

### 题意简述

> 我们定义块是指数组中所有元素的长度都等于数组长度的数组。例如， $[3, 3, 3]$ 、 $[1]$ 和 $[4, 4, 4, 4]$ 是数块，而 $[1, 1, 1]$ 和 $[2, 3, 3]$ 不是。  
> 如果一个数组可以由任意数量的块（可能为零）连接而成，那么这个数组就被称为整齐数组。请注意，空数组总是整齐的。  
> 给你一个由 $n$ 个整数组成的数组 $a$ 。求其最长整齐子序列 $^{\\text{∗}}$ 的长度。  
> $^{\\text{∗}}$ 序列 $c$ 是序列 $a$ 的子序列，如果 $c$ 可以从 $a$ 中任意删除几个（可能是零个或全部）元素。

### 解题思路

> 最长正数子序列考虑线性dp做法，注意到：  
> 1.每个最长整齐子序列一定由多个小的最长整齐子序列组成  
> 2.当且仅当当前枚举到的 $a_i$ 出现次数大于等于 $a_i$时才能发生状态转移  
> 3.转移时需要快速追踪 当前存在的 $p_{a_i}$ 下标倒数第 $a_i$ 位  
> 我们可以定义一种 $dp_i$，表示枚举到第 $i$ 位时最长的最长整齐子数组  
> 那么显然有 $dp_i= \\max({dp_i,dp_k+a_i}) (k=p_{a_i}[|p_{a_i}|-a_i]-1) $  
> 用stl内置 std::map或std::unordered_map 离散化记录下标后可以快速回答询问.

### AC code

\`\`\`cpp
//Stop learning useless algorithms, go and solve some problems, learn how to use binary search.
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
void solve(){
    int n;cin>>n;
    vector<int>a(n+2);
    vector<int>cnt(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    vector<int>dp(n+1);
    unordered_map<int,vector<int>>mp;
    for(int i=1;i<=n;i++){
        cnt[a[i]]++;
        dp[i]=dp[i-1];
        mp[a[i]].push_back(i);
        if(cnt[a[i]]>=a[i]){
            int idx=(int)mp[a[i]].size()-a[i];
            int pre=mp[a[i]][idx];
            if(idx>=0&&i-a[i]+1>=pre) {
                dp[i]=max(dp[i],dp[max(pre-1,0)]+a[i]);
            }
        }
    }
    cout<<dp[n]<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc419-e",
    title: "At419 E - Subarray Sum Divisibility",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc419/tasks/abc419 e) 给你一个长度为 的整数序列 。 您的目标",
    date: "2025-08-22",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc419/tasks/abc419_e)

### 题意简述

> 给你一个长度为 $N$ 的整数序列 $A = (A_1, A_2, \\ldots, A_N)$ 。  
> 您的目标是重复执行以下操作，使 $A$ 的每个长度为 $L$ 的连续子数组的和都是 $M$ 的倍数。  
> 选择 $i$ 这样的整数 $1 \\leq i \\leq N$ ，并将 $A_i$ 的值增加 $1$ 。  
> 求在达到目标之前可能进行的最小运算次数。

### 解题思路

> 观察数据范围，发现很小，考虑数论做法或者dp转移。  
> 观察最终状态，注意到：  
> 1.$\\sum_{i=1}^{i+L-1} {A_i} = 0（mod M）$  
> 2.$A_i \\equiv A_{i+L}(mod M)$  
> 不难得到以下做法：  
> 1.根据下标进行分组，依据数组下标 mod L 的值进行分组，代价累加为组内元素和。  
> 2.定义dp数组，$dp_{i,j}$表示 前 i 组 的和为 j (mod m)的最小代价,进行背包dp即可  
> 最后的代价就是在前 L 组 在 mod m 和为 0 的最小代价。

### AC code

\`\`\`cpp
void solve(){
    int n,m,L;
    cin>>n>>m>>L;
    vector<int>a(n+1);
    vector< vector<ll> >b(501,vector<ll>(501));
    for(int i=1;i<=n;i++) cin>>a[i];
    for(int i=1;i<=n;i++){
        for(int j=0;j<=m;j++) b[(i-1)%L+1][j]+=(j-a[i]%m+m)%m;
    }//b_{i,j},使得第 i 组 mod m意义下==j的代价
    vector< vector<ll> >dp(L+1,vector<ll>(m+1,INT_MAX));
    dp[0][0]=0;
    for(int i=1;i<=L;i++){
        for(int j=0;j<=m;j++){
            for(int k=0;k<=m;k++){
                if(dp[i-1][k]==INT_MAX) continue;
                dp[i][j]=min(dp[i][j],dp[i-1][k]+b[i][(j-k+m)%m]);
            }
        }
    }
    cout<<dp[L][0]<<endl;
    /*
    dp[i][j]=dp[i-1][(j-a[i])%m]
    前i组之和为x的最小代价
    */
}
\`\`\``,
  },
  {
    slug: "abc411-d",
    title: "At411 D - Conflict 2",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc411/tasks/abc411 d) 有 个电脑.一台服务器 和 每台 电脑 ",
    date: "2025-06-26",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc411/tasks/abc411_d)

### 题意简述

> 有 $N$ 个电脑.一台服务器 和 每台 电脑 都有一个字符串, 一开始每个字符串都是空的.  
> 现有 $Q$ 次 查询。每个查询都是以下形式:
>
> - \`1 p\`: 把第 p 个电脑的字符串换成服务器字符串.
> - \`2 p s\`: 在第 p 个电脑末尾添加字符串.
> - \`3 p\`: 把服务器字符串换成第 p 个电脑的字符串.  
>   请输出最后服务器所在字符串.

### 解题思路

> 直接模拟炸了，想要优化，  
> 考虑最后的结果字符串是由什么构成的？本质上若干次2号操作的一个链构成，  
> 考虑维护2号操作记录的字符串，以及每一次2号操作的版本，再从结果溯源，  
> 由记录的版本号从结果倒推即可。

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const int N=2e5+5;
int ver[N];//ver[0]是服务器版本号
int pre[N],m;
string _2[N];
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,q;cin>>n>>q;
    for(int i=1;i<=q;i++){
        int op,x;
        cin>>op>>x;
        if(op==1) ver[x]=ver[0];//第x个电脑版本继承服务器版本
        else if(op==2){
            ++m;
            cin>>_2[m];//第m个版本添加的字符串
            pre[m]=ver[x];//第m个版本前一个版本
            ver[x]=m;
        }
        else if(op==3) ver[0]=ver[x];//服务器版本继承第x个电脑版本
    }
    int x=ver[0];
    string ans;
    while(x){
        reverse(_2[x].begin(),_2[x].end());
        ans+=_2[x];
        x=pre[x];//成为上一个版本
    }
    reverse(ans.begin(),ans.end());
    cout<<ans<<endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc410",
    title: "At410 ABCDE",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc410/tasks/abc410 a) 求序列中大于等于 k 的数的个数 [原题",
    date: "2025-06-15",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc410/tasks/abc410_a)

### 题意简述

> 求序列中大于等于 k 的数的个数

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
int main(){
	cin.tie(0)->ios::sync_with_stdio(false);
	int n;cin>>n;
	vector<int>a(n+1);
	for(int i=1;i<=n;i++){
		cin>>a[i];
	}
	int k;cin>>k;
	int ans=0;
	for(int i=1;i<=n;i++) ans+=(a[i]>=k);
	cout<<ans<<endl;
	return 0;
}
\`\`\`

# B.Reverse Proxy

---

[原题链接](https://atcoder.jp/contests/abc410/tasks/abc410_b)

### 题意简述

> 给一个操作序列，要求把 球放进盒子里，如果 $q_i$ 是 0,把球放进球最少的盒子(如果有多个，取最小序号的)里，如果不是 0 ，把球放进 第 $q_i$ 个盒子里，求每个球是在哪个盒子里的？

### 解题思路

> 数据很小，直接暴力模拟即可

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,q;cin>>n>>q;
    vector<int>a(n+1);
    for(int i=1;i<=q;i++){
        int x;cin>>x;
        if(!x) x=min_element(a.begin()+1,a.end())-a.begin();
        ++a[x];
        cout<<x<<" \\n"[i==q];
    }
    return 0;
}
\`\`\`

# C.Rotatable Array

---

原题链接

### 题意简述

> 给定一个长为 $N$ 的序列 $A$ , 一开始 $A_i = i$. 执行以下 $Q$ 个操作  
> 操作 $1$: 使得 $A_p$ 等于 $x$.  
> 操作 $2$: 输出 $A_p$.  
> 操作 $3$: 使得数组循环左移 $k$ 位  
> 正式的说, 使得 $A$ 成为 $(A_2,A_3,\\dots,A_N,A_1)$ 重复 $k$ 次.

### 解题思路

> 很显然操作 $1$ 和操作 $2$ 我们可以直接 $O(1)$ 的完成修改和输出，难点在于操作 $3$ 的完成，由于循环移位，把整个数组看成首位相接的环，那么每次就是在环上移动，优先考虑模运算，每次移位就是对当前所有数加上一个循环左移值，我们要维护的就是这个值。

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
int main(){
	cin.tie(0)->ios::sync_with_stdio(false);
	int n,q;cin>>n>>q;
	vector<int>a(n+1);
	for(int i=1;i<=n;i++) a[i]=i;
	int k=0,p,x;
	for(int i=1;i<=q;i++){
		int op;cin>>op;
		if(op==1){
			cin>>p>>x;
			a[(p+k+n-1)%n+1]=x;
		}
		else if(op==2){
			cin>>p;
			cout<<a[(p+k+n-1)%n+1]<<endl;
		}
		else if(op==3){
			cin>>p;
			k=(k+p)%n;
		}
	}
	return 0;
}
\`\`\`

# D.XOR Shortest Walk

---

[原题链接](https://atcoder.jp/contests/abc410/tasks/abc410_d)

### 题意简述

> 给定一个 $N$ 个顶点和 $M$ 条边的有向图，其中顶点从 $1$ 到 $N$ 编号，边从 $1$ 到 $M$ 编号。边i是从顶点 $A_i$ 到顶点 $B_i$ 的有向边，权重为 $W_i$ 。  
> 找到从顶点 $1$ 到顶点 $N$ 的路径中包含的边的权重的逐位XOR的最小值。

### 解题思路

> 异或和的最短路径肯定是允许边点重复走，甚至可能有环的，因此不能采用一般简单路径的遍历方式，然后考虑如何不重不漏的遍历每一个合法的状态，考虑到每一个点可能的状态数非常的小，那么我们可以用一个 $vis_{u,j}$来记录，表示从原点走到第 $u$ 个点，最小异或和是 $j$ 的路径是否存在，然后从原点开始跑 $bfs$ 就好了

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
struct node{
    int u;ll w;
};
const int N=1005;
bool vis[N][1025];
vector<node>G[N];
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,m;cin>>n>>m;
    for(int i=1;i<=m;i++){
        int x,y;ll w;cin>>x>>y>>w;
        G[x].push_back({y,w});
    }
    queue<pair<int,ll> >Q;//点，从起点到这个点的异或和
    Q.push({1,0});
    vis[1][0]=1;
    while(!Q.empty()){
        int u=Q.front().first;
        int val=Q.front().second;
        Q.pop();
        for(auto &[v,w]:G[u]){
            if(!vis[v][val^w]){
                vis[v][val^w]=1;
                Q.push({v,val^w});
            }
        }
    }
    int ans=-1;
    for(int i=0;i<=1024;i++){
        if(vis[n][i]) {ans=i;break;}
    }
    cout<<ans<<endl;
    return 0;
}
\`\`\`

# E.Battles in a Row

---

[原题链接](https://atcoder.jp/contests/abc410/tasks/abc410_e)

### 题意简述

> 有一个游戏，按照顺序挑战 $N$ 个怪物。最初的生命值 是 $H$，魔法值是 $M$。  
> 对于第 $i$ 个挑战的怪物，他可以选择以下之一行动：  
> 不使用魔法战斗:只能在生命值至少为 $A_i$ 时选择，生命值减少 $A_i$，怪物被击败。  
> 使用魔法战斗:只能在魔法值至少为 $B_i$ 时选择，魔法值减少 $B_i$，怪物被击败。  
> 当所有 $N$ 个怪物都被击败或无法采取任何行动时，游戏结束。在游戏结束前，他能击败的最大数量的怪物是多少？

### 解题思路1

> 他是按顺序挑战，并且 **当前怪兽无论如何无法战胜就不会挑战下个怪兽**,那么考虑 $dp$ 规划 ,定义状态击败前 $i$只怪兽消耗 $j$ 点体力下的最小魔力值，初始化消耗的魔力为极大值，而击败 $0$ 只怪兽使用 $0$ 点体力消耗的魔力值为 $0$, $dp_{i,j}=dp_{i-1,j-a_i},dp_{i,j-1}+b_i$,最后从高位到低位检查的魔力值是否小于 $w$ 即可

### AC code1

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const int INF=0x3f3f3f3f;
int main(){
	cin.tie(0)->ios::sync_with_stdio(false);
	int n,h,w;cin>>n>>h>>w;
	vector<int>a(n+1),b(n+1);
	for(int i=1;i<=n;i++) cin>>a[i]>>b[i];
	vector<vector<int> >dp(n+1,vector<int>(h+1,INF));//解决前 i只怪兽消耗 j点体力值下消耗的最小魔力值
    dp[0][0]=0;
    for(int i=1;i<=n;i++){
        for(int j=0;j<=h;j++){
            if(j>=a[i]) dp[i][j]=min(dp[i-1][j-a[i]],dp[i][j]);
            dp[i][j]=min(dp[i-1][j]+b[i],dp[i][j]);
        }
    }
    int ans=0;
    for(int i=n;i>=1;i--){
        for(int j=1;j<=h;j++){
            if(dp[i][j]<=w) {
                ans=i;
                break;
            }
        }
        if(ans) break;
    }
    cout<<ans<<endl;
	return 0;
}
\`\`\`

### 解题思路2

> 定义 $dp_{i,j,k}$ 为遍历到第 $i$位消耗 $j$ 的体力和 $k$ 的魔力是否可能击败当前所有的怪兽，可能保持 1 ，不可能保持 0,考虑优化空间和时间 空间上第一维度可以直接省去，时间复杂度上考虑用 $ bitset $优化转移操作，总复杂度 $O(n^3/w)$

### AC code2

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,h,w;
    cin>>n>>h>>w;
    vector< bitset<3001> >dp(h+1);
    vector<int>a(n+1),b(n+1);
    for(int i=1;i<=n;i++) cin>>a[i]>>b[i];
    dp[h][w]=1;
    for(int i=1;i<=n;i++){
        vector< bitset<3001> >New(h+1);
        bool f=0;
        for(int j=0;j<=h;j++) {
            if(dp[j].none()) continue;//如果击败前x只怪兽消耗i点体力的情况下不可能有消耗j点魔力，那么跳过当前魔力值
            if(j>=a[i]) New[j-a[i]]|=dp[j];//消耗体力
            New[j]|=(dp[j]>>b[i]);//消耗魔力
        }
        for(int j=0;j<=h;j++) f|=New[j].any();
        if(!f) return cout<<i-1<<endl,0;
        dp=New;
    }
    cout<<n<<endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "cf-1039",
    title: "CF1039 ABCDEF",
    excerpt: "[原题链接](https://codeforces.com/contest/2117/problem/A) 有 个门，门的状态是开或关，你有且仅有一次机会使",
    date: "2025-06-09",
    category: "codeforces",
    tags: ["Codeforces", "题解"],
    math: true,
    body: `---

[原题链接](https://codeforces.com/contest/2117/problem/A)

### 题意简述

> 有 $n$ 个门，门的状态是开或关，你有且仅有一次机会使得关的门打开，每次打开时间长达 $x(s)$,当过了 $x(s)$后由按钮打开的门自动关闭，求是否可能通过所有门？

### 解题思路

> 记录一下最早关闭的门和最晚的门间隔时间，当且仅当间隔时间小于等于 $x$ 的时候可以通过

### AC code

\`\`\`cpp
void solve(){
    int n,m;cin>>n>>m;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    int st=-1,ed=-1;
    for(int i=1;i<=n;i++){
        if(a[i]==1&&st==-1) st=i;
        if(a[i]==1) ed=i;
    } 
    cout<<(ed-st+1>m?"NO":"YES")<<endl;
}
\`\`\`

# B.Shrink

---

[原题链接](https://codeforces.com/contest/2117/problem/B)

### 题意简述

> 给你一个长度 $n$,请构造一个排列，使得极大化以下操作次数，操作：选择一个位置满足 $2 \\leq i \\leq n-1 $,且 $a_{i-1} < a_i < a_{i+1} $,删掉这个数。

### 解题思路

> 显然想要删数尽可能多就是要删数后峰值也尽可能多，然后删数从最大的数开始删这样肯定最优。所以考虑从大到小把每个数添加到极大值的左右。那么按奇偶每次添加到数组开头或末尾即可。

### AC code

\`\`\`cpp
void solve(){
    int n;cin>>n;
    deque<int>Q;
    for(int i=n;i>=1;i--){
        if(i&1) Q.push_front(i);
        else Q.push_back(i);
    }
    for(auto &x:Q) cout<<x<<' ';
    cout<<endl;
}
\`\`\`

# C.Cool Partition

---

[原题链接](https://codeforces.com/contest/2117/problem/C)

### 题意简述

> 给定一个数组，要求极大化划分次数，使得每一段满足以下性质，  
> 1.段非空，2.当前段包含上一段所有元素**种类**，3.划分时不改变原数组顺序  
> 求划分最大次数

### 解题思路

> 贪心的想，能划分就划分，那么第一段一定是数组第一个元素，然后顺序遍历不断添加元素到新的一段直到出现上一段所有元素后增加段数，然后再以新添加的段作为上一段模拟。这样模拟涉及种类数和频繁删除添加操作，考虑用两个 $set$ 容器，一个存储可能输下一段的元素不断添加，一个储存上一段元素不断删除，当第二个 set 清空后交换两容器即可

### AC code

\`\`\`cpp
void solve(){
    int n;cin>>n;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    set<int>x,y;
    ll cnt=1;
    x.emplace(a[1]);
    for(int i=2;i<=n;i++){
        y.emplace(a[i]);//虚拟设新的一段
        if(x.count(a[i])) x.erase(a[i]);
        if(x.empty()){
            cnt++;
            swap(x,y);
        }
    }
    if(x.empty()) cnt++;
    cout<<cnt<<endl;
}
\`\`\`

# D.Retaliation

---

[原题链接](https://codeforces.com/contest/2117/problem/D)

### 题意简述

> 给定一个长为 $n$ 的数组 $a_1，a_2...,a_n$,当 数组所有元素归零时"爆炸",然后允许你对所有元素同时进行 $ a_i = a_i - i $ 或 $a_i = a_i - (n-i+1)$任意次操作，求最终是否可能爆炸？

### 解题思路

> 就是求解是否对于每个 $a_i$ 都存在一个特定的 $x$ 和 $y$ ，使得 $x·i+y·(n-i+1)=a_i $成立，由于对于每个数组中元素 $i$ 和 $n-i+1$ 是唯一确定的值，所以解这个二元一次方程组只需要两个元素即可，然后数组满足长度一定大于 2 ，所以可以求解。考虑求解方便性，选用两个较为方便的位置，观察到 $a_1+a_n=(n+1)·(x+y)$,$a_{i+1}-a_i=x-y$,这样求解出唯一的 $x$ 和 $y$,判定一下 $x$ 和 $y$ 的合法性然后带回原数组验证即可

### AC code

\`\`\`cpp
void solve(){
    int n;cin>>n;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    if((a[1]+a[n])%(n+1)!=0) {cout<<"NO"<<endl;return;}
    int sum=(a[1]+a[n])/(n+1);//x+y
    int sub=a[2]-a[1];//x-y
    int x=(sum+sub)/2;
    int y=(sum-sub)/2;
    if(x<0||y<0) {cout<<"NO"<<endl;return;}
    for(int i=1;i<=n;i++){
        if(x*i+y*(n-i+1)!=a[i]) {cout<<"NO"<<endl;return;}
    }
    cout<<"YES"<<endl;
}
\`\`\`

# E.Lost Soul

---

[原题链接](https://codeforces.com/contest/2117/problem/E)

### 题意简述

> 给你两个数组，允许你进行以下操作任意次，$a_i=b_{i+1},b_i=a_{i+1}$,最后要求极大化$ a_j=b_j $的列数，在操作开始前允许且仅允许一次删除任意列的操作。

### 解题思路

> 注意到，如果 $a_j=b_j$ 成立，那么可以通过 $a_{j-1}=b_j,b_{j-1}=a_j$这样操作任意次，那么一定可以使得 $a_j=b_j$前面 $j$ 个数都满足 $a_j=b_j$，所以倒叙考虑最早满足可以使得 $a_j=b_j$的下标 $j$,那么什么时候可以满足呢，又观察到沿当前数对角线 a_i,b_i+1,a_i+2 这样的位置如果与 b_i 相等，那么就一定可以成为合法的 $a_i=b_i$ 的下标，然后由于允许在所有操作开始前删去一列，那么我们考虑删去当前枚举的后一列，这样如果当前枚举 $a_i$ 后一列的合法对角线出现的数字是 $b_i$,那么一定可行。因为涉及频繁删除和查找数是否存在，考虑使用 multiset 容器，那么就得到以下会 TLE 的代码

### TLE code

\`\`\`cpp
void solve(){
    int n;cin>>n;
    vector<int>a(n+1),b(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    for(int i=1;i<=n;i++) cin>>b[i];
    multiset<int>_0,_1;
    int ans=0;
    for(int i=n;i>=1;i--){
        if(i&1){
            if(i+1<=n){
                _0.erase(_0.find(a[i+1]));
                _1.erase(_1.find(b[i+1]));
                if(_0.count(b[i])||_1.count(a[i])) ans=max(ans,i);//删第i+1列
                _0.emplace(a[i+1]);
                _1.emplace(b[i+1]);
            }
            _1.emplace(a[i]);
            _0.emplace(b[i]);
            if(_1.count(b[i])||_0.count(a[i])) ans=max(ans,i);//不删数
        } 
        else{
            if(i+1<=n){
                _1.erase(_1.find(a[i+1]));
                _0.erase(_0.find(b[i+1]));
                if(_1.count(b[i])||_0.count(a[i])) ans=max(ans,i);//删第i+1列
                _1.emplace(a[i+1]);
                _0.emplace(b[i+1]);
            }
            _0.emplace(a[i]);
            _1.emplace(b[i]);
            if(_0.count(b[i])||_1.count(a[i])) ans=max(ans,i);//不删数
        } 
    }
    cout<<ans<<endl;
}
\`\`\`

### 优化思路

> $multiset$ 常数和 $lg$ 级别复杂度太大了，这题 $a_i$ 是不会超过 $n$ 的，那么我们考虑用静态数组平替每一个 $multiset$

### AC code

\`\`\`cpp
const int N=2e5+5;
int mpA[N],mpB[N];
void solve(){
    int n;cin>>n;
    vector<int>a(n+1),b(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    for(int i=1;i<=n;i++) cin>>b[i];
    int ans=0;
    for(int i=n;i>=1;i--){
        if(i&1){
            if(i+1<=n){
                --mpB[a[i+1]];
                --mpA[b[i+1]];
                if(mpB[b[i]]||mpA[a[i]]) ans=max(ans,i);//删第i+1列
                ++mpB[a[i+1]];
                ++mpA[b[i+1]];
            }
            ++mpA[a[i]];
            ++mpB[b[i]];
            if(mpA[b[i]]||mpB[a[i]]) ans=max(ans,i);//不删数
        } 
        else{
            if(i+1<=n){
                --mpA[a[i+1]];
                --mpB[b[i+1]];
                if(mpA[b[i]]||mpB[a[i]]) ans=max(ans,i);//删第i+1列
                ++mpA[a[i+1]];
                ++mpB[b[i+1]];
            }
            ++mpB[a[i]];
            ++mpA[b[i]];
            if(mpB[b[i]]||mpA[a[i]]) ans=max(ans,i);//不删数
        } 
    }
    cout<<ans<<endl;
    fill(mpA,mpA+1+n,0);
    fill(mpB,mpB+1+n,0);
}
\`\`\`

# F.Wildflower

---

[原题链接](https://codeforces.com/contest/2117/problem/F)

### 题意简述

> 给你一棵树，以 $1$ 为根节点，每个节点的值都可以是 \${1,2}$,记 s_i 是 $i$ 的子树值之和，如果树 $s_1,s_2,...s_n$中没有重复的数，那么这个树是特殊的，求使得这个树是特殊的数的节点取值的方式有多少种？

### 解题思路

> 因为每个节点取值最多有两种，所以叶子节点数一定要恒小于2的，如果叶子节点数大于 3 ，那么那么叶子节点取值必有一个与两外两个重复，方案数是 0 种。如果只有一个叶子节点，由于从叶子节点到根直链上的数满足递增，所以无论如何取值都不重复，方案数是 $2^n$ 种。如果叶子节点数有两个。  
> 分类考虑，第一种左右叶子到他们最近公共祖先距离相等，那么左右叶子一定是1，2 2 2 2...,2 2 2 2...这种赋值方式。所以此时种类数就是 $2^{dep_{LCA(L,R)}}·2$  
> 第二种，左右叶子节点到最近公共祖先距离不相等，如果长链先取 1 2 2 2一直到和短链长度相同时那么此时取值方式 有 $2^{abs(r-l)-1}$种,如果长链先取 2 2 2 2一直到和短链长度相同，此时取值方式有 $2^{abs(r-l)}$种，所以此时种类数就是 $2^{dep_{LCA(L,R)}+abs(r-l-1)·3}$种，综上，  
> $ans(u,v,n) = 
\\begin{cases} 
2^n & leafs=1\\\\
2^{dep_{LCA(u,v)}}·2 & leafs=2 \\land dep_u = dep_v\\\\ 
2^{dep_{LCA(u,v)}}·2^{abs(u-v-1)}·3 & leafs=2 \\land dep_u \\neq dep_v \\\\
0 & leafs\\neq2
\\end{cases}$

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll mod=1e9+7;
const int N=2e5+5;
vector<int>G[N];
vector<int>pow_2(N);
int d[N],fa[N],n;
int anc[N][25];
void dfs(int u,int f){
    fa[u]=f;
    d[u]=d[f]+1;
    for(auto &v:G[u]){
        if(f==v) continue;
        anc[v][0]=u;
        dfs(v,u);
    }
}
void init(){
    for(int j=1;j<=21;j++){
        for(int i=1;i<=n;i++){
            anc[i][j]=anc[anc[i][j-1]][j-1];
        }
    }
}
int LCA(int u,int v){
    if(d[u]<d[v]) swap(u,v);
    for(int i=21;i>=0;i--){
        if(d[anc[u][i]]>=d[v]){
            u=anc[u][i];
        }
    }
    if(u==v) return u;
    for(int i=21;i>=0;i--){
        if(anc[u][i]!=anc[v][i]){
            u=anc[u][i];
            v=anc[v][i];
        }
    }
    return anc[u][0];
}//倍增LCA板子
void clearTest(){
    fill(d+1,d+1+n,0);
    fill(fa+1,fa+1+n,0);
    fill(G+1,G+1+n,vector<int>());
    for(int i=1;i<=n;i++){
        for(int j=0;j<=21;j++){
            anc[i][j]=0;
        }
    }
}
void solve(){
    cin>>n;
    for(int i=1;i<n;i++){
        int x,y;cin>>x>>y;
        G[x].push_back(y);
        G[y].push_back(x);
    }
    dfs(1,0);
    init();
    vector<int>leaf;
    for(int i=2;i<=n;i++){
        if(G[i].size()==1) leaf.push_back(i);
    }
    if(leaf.size()==1){
        cout<<pow_2[n]<<endl;
        clearTest();
        return;
    }
    if(leaf.size()!=2){
        cout<<0<<endl;
        clearTest();
        return;
    }
    int u=leaf[0],v=leaf[1];
    u=LCA(u,v);
    int l=d[leaf[0]]-d[u];//左链到LCA的距离
    int r=d[leaf[1]]-d[u];//右链到LCA的距离
    ll f;//左右链的可能性
    if(l==r) f=2;
    else f=3LL*pow_2[abs(l-r)-1]%mod;//2^abs(r-l)+2^(abs(r-1)-1)=3*(abs(r-l)-1);
    ll ans=f*pow_2[d[u]]%mod;
    cout<<ans<<endl;
    clearTest();
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    pow_2[0]=1;
    for(int i=1;i<N;i++) pow_2[i]=pow_2[i-1]*2%mod;//预处理2的幂次
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc300-e",
    title: "At300 E - Dice Product 3",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc300/tasks/abc300 e) 给定一个初始为 的数，每次掷一个1 6的",
    date: "2025-06-08",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc300/tasks/abc300_e)

### 题意简述

> 给定一个初始为 $1$ 的数，每次掷一个1~6的骰子，在原来的数上乘以骰子上的数，给定一个数 $n$，掷骰子直到数大于等于 $n$ 时停止，求最终停止在 $n$ 的概率，所有数均 取模 $998244353$。

### 解题思路1

> 概率 dp ，推式子 ,显然有$f[n]=1/6·(f[n]+f[n/2]+f[n/3]+f[n/4]+f[n/5]+f[n/6])$，  
> 移项，化简，得 $f[n]=1/5·(f[n/2]+f[n/3]+f[n/4]+f[n/5]+f[n/6])$，注意特判是否整除。这个式子的每一项都可以看作 n 继续递归，直到求出 $1$ 的时候进行返回。因为递归次数的限制，考虑利用 $map$ 记忆化处理每一次的结果。

### AC code1

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll mod=998244353;
ll q_pow(ll a,ll b){
    ll s=1LL;
    while(b){
        if(b&1){
            s=s*a%mod;
        }
        a=a*a%mod;
        b>>=1;
    }
    return s;
}
ll p;
map<ll,ll>mp;
ll dfs(ll x){
    if(x==1) return 1;
    if(mp.count(x)) return mp[x];
    ll ans=0;
    if(x%2==0) ans=(ans+dfs(x/2)*p%mod)%mod;
    if(x%3==0) ans=(ans+dfs(x/3)*p%mod)%mod;
    if(x%4==0) ans=(ans+dfs(x/4)*p%mod)%mod;
    if(x%5==0) ans=(ans+dfs(x/5)*p%mod)%mod;
    if(x%6==0) ans=(ans+dfs(x/6)*p%mod)%mod;
    return mp[x]=ans;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    ll n;cin>>n;
    p=q_pow(5LL,mod-2);
    cout<<dfs(n)<<endl;
    return 0;
}
\`\`\`

### 解题思路2

> 本着几乎所有记忆化的搜索都可以改成dp的原则，我们考虑这题的 $dp$ 形式，发现每次记忆化其实就是对每个因子出现概率做了记录，避免大量重复统计因子的概率。对 n 考虑质因数分解

### AC code2

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll mod=998244353;
ll q_pow(ll a,ll b){
    ll s=1LL;
    while(b){
        if(b&1){
            s=s*a%mod;
        }
        a=a*a%mod;
        b>>=1;
    }
    return s;
}
ll f[65][65][65];
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    ll n;cin>>n;
    ll p=q_pow(5LL,mod-2);
    int _2=0,_3=0,_5=0;
    while(n%2==0) n/=2,++_2;
    while(n%3==0) n/=3,++_3;
    while(n%5==0) n/=5,++_5;
    if(n!=1) return cout<<0<<endl,0;
    f[0][0][0]=1LL;
    for(int i=0;i<=_2;i++){
        for(int j=0;j<=_3;j++){
            for(int k=0;k<=_5;k++){
               (f[i+1][j][k]+=f[i][j][k]*p%mod)%=mod;//2
               (f[i][j+1][k]+=f[i][j][k]*p%mod)%=mod;//3
               (f[i+2][j][k]+=f[i][j][k]*p%mod)%=mod;//4
               (f[i][j][k+1]+=f[i][j][k]*p%mod)%=mod;//5
               (f[i+1][j+1][k]+=f[i][j][k]*p%mod)%=mod;//6
            }
        }
    }
    cout<<f[_2][_3][_5]<<endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "nc-monthly-117f",
    title: "牛客小白月赛117 F.中位数",
    excerpt: "[原题链接](https://ac.nowcoder.com/acm/contest/111309/F) 给定一个整数 ，现在对于一个长度为 的排列 ，其价",
    date: "2025-06-02",
    category: "nowcoder",
    tags: ["牛客", "题解"],
    math: true,
    body: `---

[原题链接](https://ac.nowcoder.com/acm/contest/111309/F)

### 题意简述

> $\\hspace{15pt}$给定一个整数 $n$，现在对于一个长度为 $n$ 的排列 $p_1,p_2,\\dots,p_n$，其价值 $\\operatorname{v}(p)$ 定义为：  
> $\\operatorname{v}(p)=\\textstyle\\prod\\limits_{l=1}^{n}\\textstyle\\prod\\limits_{r=l}^{n}\\operatorname{mid}(l,r)$  
> $\\hspace{15pt}$现在，需要你求出所有 $n!$ 种不同排列的价值的总乘积。由于答案可能很大，请将答案对 $1\\,610\\,612\\,741$（TXT文本复制：1610612741）取模后输出。  
> 【名词解释】  
> $\\hspace{15pt}$$\\operatorname{mid}(l,r)$ 指的是区间 $[l,r]$ 内**第** $\\left \\lceil \\tfrac{r-l+1}{2} \\right \\rceil$ **大**的数值，例如：数组 $\\{1,2,3,4\\}$ 中第 $1$ 大是 $4$，第 $2$ 大是 $3$，第 $3$ 大是 $2$，第四大是 $1$，所以，这个数组的中位数是第 $2$ 大的数，是 $3$。

### 解题思路

> 贡献法分析，考虑每个数 $a_i$ 成为中位数的可能种类数 $p_i$ 最后的答案就是 $ans=i_1^{p_1}·i_2^{p_2}·i_3^{p_3}...i_n^{p_n}$,现单独考虑每个数成为中位数的种类数 $p_i$如何计算， 当一个数成为中位数时可以枚举区间长度，如果当前区间长度为 $len$ .则左边肯定有 $[len/2]$个元素 ，而右边有 $[\\frac{len}{2} - (len\\%2==0)]$ 个元素,在考虑区间内部所有数全排列和区间外数全排列，再乘上区间内外相对顺序，最后得到公式 $p_i= C_{i-1}^{\\frac{len}{2}}·C_{n-i}^{[\\frac{len}{2} - (len\\%2==0)]}·len!·(n-len+1)!$ 。注意由于欧拉降幂，幂次里面的数模数是$\\mod-1$,外面才是 $mod$ .

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll mod=1610612741;
const ll MOD=mod-1;//欧拉降幂
ll q_pow(ll a,ll b,ll m=mod){
    ll s=1;
    while(b){
        if(b&1){
            s=s*a%m;
        }
        a=a*a%m;
        b>>=1;
    }
    return s;
}
struct Comb{
    vector<vector<ll> >C;
    vector<ll>fac;
    Comb(int n){
        init(n);
    }
    void init(int n){
        C.resize(n+1);
        fac.resize(n+1);
        for(int i=0;i<=n;i++) C[i].resize(n+1);
        for(int i=0;i<=n;i++){
            C[i][0]=1;
            for(int j=1;j<=i;j++){
                C[i][j]=(C[i-1][j]+C[i-1][j-1])%MOD;
            }
        }
        fac[0]=1;
        for(int i=1;i<=n;i++) fac[i]=fac[i-1]*i%MOD;
    }
}comb(6e3+5);//组合数板子
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n;cin>>n;
    ll ans=1LL;
    for(int i=1;i<=n;i++){ //枚举谁是中位数
        ll tot=0;
        for(int len=1;len<=n;len++){//中位数区间的长度
            ll c=comb.C[i-1][len/2]*comb.C[n-i][len/2-(len%2==0)]%MOD;
            ll t=comb.fac[len]*comb.fac[n-len+1]%MOD;
            tot=(tot+c*t%MOD)%MOD;
        }
        ans=ans*q_pow(i,tot%MOD)%mod;
    }
    cout<<ans<<endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc408",
    title: "At408 ABCDE",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc408/tasks/abc408 a) 满足任意时刻序列 输出 ，否则 ,注意 ",
    date: "2025-06-01",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc408/tasks/abc408_a)

### 题意简述

> 满足任意时刻序列 $a_{i+1}-a_{i} \\leq s$ 输出$yes$，否则$no$,注意 $0-idx$

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
int main(){
    int n,s;cin>>n>>s;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    bool f=1;
    for(int i=0;i<n;i++){
        if(a[i+1]-a[i]>s) f=0; 
    }
    if(f) cout<<"Yes"<<endl;
    else cout<<"No"<<endl;
    return 0;
}
\`\`\`

# B.Compression

---

[原题链接](https://atcoder.jp/contests/abc408/tasks/abc408_b)

### 题意简述

> 对输入序列升序排序后去重

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
int main(){
    int n;cin>>n;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    sort(a.begin()+1,a.end());
    a.erase(unique(a.begin()+1,a.end()),a.end());
    cout<<a.size()-1<<endl;
    for(int i=1;i<a.size();i++) cout<<a[i]<<' ';
    cout<<endl;
    return 0;
}
\`\`\`

# C.Not All Covered

---

[原题链接](https://atcoder.jp/contests/abc408/tasks/abc408_c)

### 题意简述

> 有 $n$ 条线段，第 $i$条线段覆盖 $l_i,r_i$的区间，求区间最小被覆盖的点被覆盖的次数

### 解题思路

> 范围十分小，甚至不需要离散化，直接差分后前缀和统计即可

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
int main(){
    int n,m;cin>>n>>m;
    vector<int>a(n+2);
    for(int i=1;i<=m;i++){
        int l,r;cin>>l>>r;
        ++a[l],--a[r+1];
    }
    for(int i=1;i<=n;i++) a[i]+=a[i-1];
    ll minl=INT_MAX;
    for(int i=1;i<=n;i++) minl=min(minl,(ll)a[i]);
    cout<<minl<<endl;
    return 0;
}
\`\`\`

# D.Flip to Gather

---

[原题链接](https://atcoder.jp/contests/abc408/tasks/abc408_d)

### 题意简述

> 维护01字符串，进行任意次操作，每次操作可以修改任意一个位置的 $0$ 变成 $1$，或 $1$ 变成 $0$ 求满足使得01串中的连续1区间最大出现1次的极小修改次数。

### 解题思路1

> 不妨考虑$01$串最后状态的可能性，全0，前缀0后跟随若干1，前缀0后跟随若干1后跟随若干0，不妨根据这三种状态规划动态规划数组，$dp_{i,0}$表示前 $i$ 个位置是全0的最小操作次数，$dp_{i,1}$表示前 $i$ 个位置是前缀0和若干1组合的最小操作次数，$dp_{i,2}$ 表示前  
> $i$ 个位置是前缀0和若干1组合再加上若干0的最小操作次数，则有状态转移方程 $dp_{i,0}=dp_{i-1,0}+(s_i \\neq 0)$,$dp_{i,1}=min(dp_{i-1,0},dp_{i-1,1})+(s_i \\neq 1)$,$dp_{i,2}=min(dp_{i-1,1},dp_{i-1,2})+(s_i \\neq 0)$.

### AC code1

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
void solve(){
    int n;cin>>n;
    string s;cin>>s;
    vector<vector<ll> >dp(n+1,vector<ll>(3,INT_MAX));
    dp[0][0]=0;
    for(int i=1;i<=n;i++){
        dp[i][0]=dp[i-1][0]+(s[i-1]!='0');
        dp[i][1]=min(dp[i-1][0],dp[i-1][1])+(s[i-1]!='1');
        dp[i][2]=min(dp[i-1][1],dp[i-1][2])+(s[i-1]!='0');
    }
    cout<<min({dp[n][0],dp[n][1],dp[n][2]})<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\`

### 解题思路2

> 注意到，最终状态一定是中间一段 $1$ 两边为 $0$ ,其中中间1的个数可以取 $[0,n]$,考虑对于每个 $[l_i,r_i]$是1的区间如何修改，使得满足条件，显然有操作次数等于区间内的 $0$ 的个数和区间外 $1$ 的个数之和，假设 $sum_0$ 是前缀0的个数，$sum_1$ 是前缀1的个数，则当前修改次数为 $sum_{0,r}-sum_{0,l-1}+sum_{1,n}-(sum_{1,r}-sum_{1,l-1})$,记 $C_i=sum_{0,i}-sum_{1,i}$,则有修改次数为 $C_r-C_{l-1}+sum_{1,n}$,又因为对一个字符串 $sum_{1,n}$的值是固定的，那么我们只需要枚举 $C_r-C_{l-1}$，记录最小值即可

### AC code2

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
void solve(){
    int n;cin>>n;
    string s;cin>>s;
    int Sum=count(s.begin(),s.end(),'1');
    int pre=0;
    int res=0;
    for(char &c:s){
        pre=min(0,pre)+(c=='1'?-1:1);
        res=min(res,pre);
    }
    cout<<Sum+res<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\`

# E.Minimum OR Path

---

[原题链接](https://atcoder.jp/contests/abc408/tasks/abc408_e)

### 题意简述

> 给定一个 $n$ 个点 $m$ 条边的无向联通图，保证无自环，求从 $1$ 到 $n$ 的所有简单路径中，对其边权连续按位或的最小值。

### 解题思路

> 因为是位运算，可以拆位考虑。又要求最小值，不妨贪心的想，最开始初始化 $ans$ 为一个极大值 ，其二进制为 $111...1$ ，然后从高位逐位判断，如果当前位是 $0$ 是否可以更新一条从 $1$ 到 $n$ 的通路。具体做法是，遍历每一条边，判断当前边权是不是 $ans$ 的子集,是则连边，最后有通路则这一位为 $0$，否则为 $1$,

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
struct DSU{
    vector<int>f,siz;
    DSU(int n){
        init(n);
    }
    void init(int n){
        f.resize(n+1);
        siz.assign(n+1,1);
        iota(f.begin(),f.end(),0);
    }
    int find(int x){
        return x==f[x]?x:f[x]=find(f[x]);
    }
    bool Union(int x,int y){
        int fx=find(x),fy=find(y);
        if(fx==fy) return 0;
        f[fx]=fy;
        siz[fx]+=siz[fy];
        return 1;
    }
    bool Same(int x,int y){
        return find(x)==find(y);
    }
};
struct edge{
    int x,y;ll w;
};
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,m;cin>>n>>m;
    vector<edge>a(m+1);
    for(int i=1;i<=m;i++) cin>>a[i].x>>a[i].y>>a[i].w;
    int ans=(1<<30)-1;
    for(int k=29;k>=0;k--){
        int t=(ans^(1<<k));
        DSU dsu(n);
        for(int i=1;i<=m;i++){
            if((a[i].w|t)==t) dsu.Union(a[i].x,a[i].y);
        }
        if(dsu.Same(1,n)) ans=t;
    }
    cout<<ans<<endl;
}
\`\`\``,
  },
  {
    slug: "nc-94f",
    title: "牛客周赛 94 F 小苯的小球分组",
    excerpt: "[原题链接](https://ac.nowcoder.com/acm/contest/110696/F) 小苯有 个小球，其中第 个小球的颜色为 。从其中取",
    date: "2025-05-31",
    category: "nowcoder",
    tags: ["牛客", "题解"],
    math: true,
    body: `---

[原题链接](https://ac.nowcoder.com/acm/contest/110696/F)

### 题意简述

> $\\hspace{15pt}$小苯有 $n$ 个小球，其中第 $i$ 个小球的颜色为 $a_i$。从其中取出一些小球，组成一个小球集合 $\\Bbb S$。定义小球集合 $\\Bbb S$ 的函数 $f(\\Bbb S)$，表示将小球集合 $\\Bbb S$ 分为若干组，满足以下**所有条件**的最少分组个数：  
> $\\hspace{23pt}\\bullet$ 每组最多有 $2$ 个球；  
> $\\hspace{23pt}\\bullet$ 组内有 $2$ 个球的组，这 $2$ 个球的颜色不同。  
> $\\hspace{15pt}$现在小苯希望你求出这 $n$ 个小球的所有非空子集（按位置区分）所对应的 $f$ 函数值之和。由于答案可能很大，请将答案对 $998\\,244\\,353$ 取模后输出。

### 解题思路

> 先单独考虑一个集合中分组个数的可能性，发现根据区间绝对众数的性质，有分组个数一定是$ max(n/2,cnt_{max})$,即一定是区间元素个数除以 $2$ 向上取整或者 区间出现次数最多的数的出现次数。不妨假设原先所有集合对原序列的贡献是 $[n/2]$ ，在考虑哪些集合可能被误算了，消去误算集合的影响后得到的一定是答案。如果原序列所有集合的贡献都是 $[n/2]$ 考虑枚举集合长度，那贡献的答案就是 $ \\sum_{i=1}^{len} C(len,i)·[n/2]$,在考虑统计第二种贡献的影响， $\\sum_{i=1} ^{n} \\sum_{j=1}^{sum} \\sum _{k=0}^{min(j,sum-cnt_i)}C(cnt_i,j)·C(sum-cnt_i,k)·j $ ，表示在第二种贡献是先在原序列中选取一种颜色，然后选取这种颜色出现次数，然后选取其他元素出现次数，最后将这些枚举值相乘即是答案

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll inf=1e18;
const ll mod=998244353;
struct Comb{
    vector<ll>fac,inv_fac;
    Comb(int n){ init(n);}
    ll q_pow(ll a,ll b){
        ll s=1;
        while(b){
            if(b&1){
                s=s*a%mod;
            }
            a=a*a%mod;
            b>>=1;
        }
        return s;
    }
    void init(int n){
        fac.resize(n+1);
        inv_fac.resize(n+1);
        fac[0]=1;
        for(int i=1;i<=n;i++) fac[i]=i*fac[i-1]%mod;
        inv_fac[n]=q_pow(fac[n],mod-2);
        for(int i=n-1;i>=0;i--) inv_fac[i]=(i+1)*inv_fac[i+1]%mod;
    }
    ll C(ll x,ll y){
        return fac[x]*inv_fac[x-y]%mod*inv_fac[y]%mod;
    }
    ll A(ll x,ll y){
        return fac[x]*inv_fac[y]%mod;
    }
}comb(5005);//组合数板子
void solve(){
    int n;cin>>n;
    vector<ll>a(n+1);
    map<ll,ll>mp;
    for(int i=1;i<=n;i++) cin>>a[i],mp[a[i]]++;
    ll ans=0;
    for(int i=1;i<=n;i++){
        ans=(ans+(i+1LL)/2*comb.C(n,i)%mod)%mod;
    }//假设众数来源全是第一种
    sort(a.begin()+1,a.end());
    ll sum=n;
    a.erase(unique(a.begin()+1,a.end()),a.end());
    n=a.size()-1LL;
    for(int i=1;i<=n;i++){
        for(int j=1;j<=mp[a[i]];j++){
            for(int k=0;k<=min(j-1LL,sum-mp[a[i]]);k++){
                ll del=(k+j+1LL)/2*comb.C(mp[a[i]],j)%mod*comb.C(sum-mp[a[i]],k)%mod;
                ll add=j*comb.C(mp[a[i]],j)%mod*comb.C(sum-mp[a[i]],k)%mod;
                ans=(ans-del+mod)%mod;
                ans=(ans+add)%mod;
            }
        }
    }//尝试累加第二种并消去第一种的影响
    cout<<ans<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\``,
  },
  {
    slug: "cf-edu-175c",
    title: "CF-EDU-175-C. Limited Repainting",
    excerpt: "[原题链接](https://codeforces.com/contest/2070/problem/C) 给一个初始为长为 的全 字符串 ，在给定一个等长",
    date: "2025-05-28",
    category: "codeforces",
    tags: ["Codeforces", "题解"],
    math: true,
    body: `---

[原题链接](https://codeforces.com/contest/2070/problem/C)

### 题意简述

> 给一个初始为长为 $n$ 的全 $R$ 字符串 $S$ ，在给定一个等长目标字符串 $T$和一个惩罚数组 $a$ ，定义惩罚值是 $S_i \\neq T_i$ 下对应的最大 $a_i$ 现要求最小化惩罚值。

### 解题思路

> 最小化最大值，显然存在单调性，不难想到二分枚举答案，难点在 $check$函数 的考虑，想要尽可能划分少的段数，这里给出两种考虑的方式，先使用动态规划考虑最优划分方案，定义 $dp_{ij}$为仅考虑前i个位置当前位置是$j(0,1)$的状态，其中0表示红色，1表示蓝色下选择的最小划分段数,则有转移方程 $dp_{i,1}=min(dp_{i-1,0}+1,dp_{i-1,1})$,$dp_{i,0}=min(dp_{i-1,0},dp_{i-1,1})$,当且仅当当前颜色是 $j$ 或可修改为 $j$ 时可以发生转移。
>
> 从这个线性dp开始思考，会发现最后的贡献只在是$dp_{i,1}=dp_{i-1,0}+1$ 这里产生，即前一位是红色当前必须是蓝色时对结果产生+1的贡献，这样又可以得到本题的贪心做法：初始化字符变量为 $R$,当当前惩罚值小于二分枚举的惩罚值时默认覆盖字符串为字符变量，当惩罚值大于二分枚举到的成罚值时修改字符变量的值为当前枚举的 $S_i$，判断当前$S$ 和 $T$的匹配性，当不匹配且当前目标串 $T_i=B$时划分段数增加，最后判断划分段数是否小于k即可

### AC code(dp)

\`\`\`cpp
void solveDp(){
    int n,k;cin>>n>>k;
    string s;cin>>s;
    s="&"+s;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    auto check=[&](ll x) ->bool {
        vector<vector<int> >dp(n+1,vector<int>(2));
        dp[0][1]=n+1;
        //考虑前i格,第i格是红，蓝的最小操作数
        for(int i=1;i<=n;i++){
            dp[i][0]=dp[i][1]=n+1;
            if(s[i]=='R'||a[i]<=x) dp[i][0]=min(dp[i-1][1],dp[i-1][0]);
            if(s[i]=='B'||a[i]<=x) dp[i][1]=min(dp[i-1][1],dp[i-1][0]+1);
        }
        return min(dp[n][0],dp[n][1])<=k;
    };
    ll l=0,r=*max_element(a.begin()+1,a.end());
    while(l<=r){
        ll mid=l+(r-l)/2;
        if(check(mid)) r=mid-1;
        else l=mid+1;
    }
    cout<<l<<endl;
}
\`\`\`

### AC code(Greedy)

\`\`\`cpp
void solveGreedy(){
    int n,k;cin>>n>>k;
    string s;cin>>s;
    s="&"+s;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    auto check=[&](ll x) ->bool {
        int cnt=0;
        char st='R';
        for(int i=1;i<=n;i++){
            if(a[i]>x){
                if(st!='B'&&s[i]=='B') cnt++;
                st=s[i];
            }
        }
        return cnt<=k;
    };
    ll l=0,r=*max_element(a.begin()+1,a.end());
    while(l<=r){
        ll mid=l+(r-l)/2;
        if(check(mid)) r=mid-1;
        else l=mid+1;
    }
    cout<<l<<endl;
}
\`\`\``,
  },
  {
    slug: "abc382-e",
    title: "At382 E - Expansion Packs",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc382/tasks/abc382 e) 有无限个独立的牌组，每个牌组有n张卡组成",
    date: "2025-05-26",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc382/tasks/abc382_e)

### 题意简述

> 有无限个独立的牌组，每个牌组有n张卡组成，每张卡是稀有卡的概率位 $p_i$ ，求抽到稀有卡的数量不小于x的需要抽的卡组数量的期望.

### 解题思路

> 显然每个牌组拥有稀有牌的数量也是一个不确定的，可以用一个数组存储当前牌组有 $i$ 张稀有牌的概率是多少，转移方程为 $f[i][j]=f[i-1][j-1]·p[i]+f[i-1][j]·1-p[i]$,所求出的$f[n][i]$就是每个牌组有 $i$ 张牌的概率,确定这个之后思考牌组概率与最终需要期望的关系。注意到，期望可以通过概率进行逐步转移，考虑动态规划。定义 $ans[i]$ 为抽到稀有卡数量不小于x至少需要抽到卡组数量的期望，那么就可以得到转移方程 $ans[i]=\\sum_{j=0} ^n ans[max(i-j,0)]·f[j]+1$,由于 $ans[i]$ 能从 $ans[i]·f[0]$ 转移过来,所以需要移项，除到右边 $ans[i]=ans[i]·f[0]+\\sum_{j=1} ^n ans[max(i-j,0)]·f[j]+1$,所以有$ans[i]=(\\sum_{j=1} ^n ans[max(i-j,0)]·f[j]+1)/(1-f[0])$

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll inf=1e18;
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,m;
    cin>>n>>m;
    vector<long double>p(n+1);
    for(int i=1;i<=n;i++){
        int x;cin>>x;
        p[i]=1.0L*x/100;
    }
    vector<vector<long double> >f(n+1,vector<long double>(n+1));
    f[0][0]=1.0;
    for(int i=1;i<=n;i++){
        f[i][0]=f[i-1][0]*(1.0L-p[i]);
        for(int j=1;j<=n;j++){
            f[i][j]=f[i-1][j-1]*p[i]+f[i-1][j]*(1.0L-p[i]);
        }
    }
    vector<long double>ans(m+1);
    for(int i=1;i<=m;i++){
        ans[i]=1.0L;
        for(int j=1;j<=n;j++){
            ans[i]+=ans[max(i-j,0)]*f[n][j];
        }
        ans[i]/=(1.0L-f[n][0]);  
    }
    cout<<fixed<<setprecision(16)<<ans[m]<<endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc381-e",
    title: "At381 E - 11/22 Subsequence",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc381/tasks/abc381 e) 定义1122字符串，当一个字符串长度是奇",
    date: "2025-05-25",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc381/tasks/abc381_e)

### 题意简述

> 定义1122字符串，当一个字符串长度是奇数，中心为'/'字符，左边都是1，右边都是2,这个字符串是1122字符串，现在给你一个字符串和Q组查询，每组查询划定一个区间$[L,R]$,对于每一个询问要求求出这个字符串第 $L$ 位到第 $R$ 位最长1122字符串的长度。

### 解题思路

> 直接暴力求解是 $O(n·n·q)$ 的复杂度，肯定会超时，考虑对于维护'/'位置以及'/'字符左边极长的1的个数 $num1$ 和右边极长的2的个数 $num2$,这个'/'对答案的贡献就是min(num1,num2)*2+1。对于左边极长的1的个数和右边极长的2的个数可以用前缀和维护，那么我们要求解的问题就转化到了如何在一个[L,R]上的区间快速找到'/'的所有合法位置，那么我们可以预处理出所有合法的'/'位置数组，查询时对数组进行二分查找

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll inf=1e18;
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,q;cin>>n>>q;
    string s;
    cin>>s;
    vector<int>pre1(n+1);
    vector<int>pre2(n+1);
    vector<int>m(1);
    for(int i=0;i<s.size();i++){
        pre1[i+1]=pre1[i]+(s[i]=='1');
        pre2[i+1]=pre2[i]+(s[i]=='2');
        if(s[i]=='/') m.push_back(i+1);
    }
    for(int i=1;i<=q;i++){
        int L,R;cin>>L>>R;
        int l=1,r=m.size()-1;
        int ans=0;
        while(l<=r){
            int mid=l+r>>1;
            if(m[mid]<L) l=mid+1;
            else if(m[mid]>R) r=mid-1;
            else{
                int num1=pre1[m[mid]]-pre1[L-1];
                int num2=pre2[R]-pre2[m[mid]-1];
                ans=max(ans,2*min(num1,num2)+1);
                if(num1<=num2) l=mid+1;
                else r=mid-1;
            }
        }
        cout<<ans<<endl;
    }
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc407",
    title: "At 407 ABCDE",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc407/tasks/abc407 a) 四舍五入求a/b的值 [原题链接](ht",
    date: "2025-05-25",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc407/tasks/abc407_a)

### 简述题意

> 四舍五入求a/b的值

### AC code

\`\`\`cpp
void solve(){
    int n,m;cin>>n>>m;
    cout<<round(1.0*n/m)<<endl;
}
\`\`\`

# B.P(X or Y)

---

[原题链接](https://atcoder.jp/contests/abc407/tasks/abc407_b)

### 简述题意

> 枚举 $[1,6]$ 构成的所有无序对,求满足以下两种其一的概率，无序对两元素之和大于等于a,无序对两元素绝对值差大于等于b

### AC code

\`\`\`cpp
void solve(){
    ll ans=0;
    int a,b;cin>>a>>b;
    for(int i=1;i<=6;i++){
        for(int j=1;j<=6;j++){
            ans+=(i+j>=a||abs(i-j)>=b);
        }
    }
    cout<<fixed<<setprecision(15)<<1.0L*ans/36<<endl;
}
\`\`\`

# C.Security 2

---

[原题链接](https://atcoder.jp/contests/abc407/tasks/abc407_c)

### 简述题意

> 给定一个初始为空的数字字符串，现在有两种操作，操作一，在字符串末尾添加0，操作二，使字符串每个元素都增加1，数字对应转化为$0 1 2 3 4 5 6 7 8 9->1 2 3 4 5 6 7 8 9 0$,现在想要求初始字符串到目标字符串的最小操作数

### 解题思路

> 单独考虑每一位字符和下一位字符的关系，当前字符一定比下一位字符生成的早，并且早的时间内进行操作二的次数最好是在0~10之内的，这样就得到了比较显然的思路，顺序枚举每一个位置，统计后一位比当前位置多使用的操作二（$mod\\,10$），对于末尾元素单独统计，最后再加上字符串长度

### AC code

\`\`\`cpp
void solve(){
    string s;cin>>s;
    int n=s.size();
    ll ans=0;
    for(int i=0;i<n-1;i++){
        ans+=(s[i]-s[i+1]+10)%10;
    }
    ans+=s.back()-'0';
    ans+=n;
    cout<<ans<<endl;
}
\`\`\`

# D.Domino Covering XOR

[原题链接](https://atcoder.jp/contests/abc407/tasks/abc407_d)

### 题意简述

> 给定一个长为 $n$ 宽为 $m$ 的矩阵，要求放置任意长为 $2$ 宽为 $1$ 的小木条遮住矩阵上任意元素，其中小木条不可与小木条重叠，也不可超过矩阵范围，放置次数不限，要求求解没有被遮住的元素最大异或和

### 解题思路

> 对于每一位 $a_{ij}$ 单独考虑,他对结果产生贡献的方式有三种，1.被横着遮住，2.被竖着遮住，3.没被遮住，分别对应 $a_{i,j}$，$a_{i+1,j}$不异或，$a_{i,j}$，$a_{i,j+1}$不异或，由于数据范围十分小，考虑从起点开始深度搜索，枚举三种情况，时间复杂度$O(n·m·2^{n·m})$

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const int N=25;
ll a[N][N];
bool vis[N][N];
ll ans;
int n,m;
void dfs(int k,ll t){
    if(k==n*m){
        ans=max(ans,t);
        return;
    }
    int x=(k-1)%n+1,y=(k-1)/n+1;
    if(!vis[x][y]&&!vis[x+1][y]&&x<n){
        vis[x][y]=vis[x+1][y]=1;
        dfs(k+1,t^a[x][y]^a[x+1][y]);
        vis[x][y]=vis[x+1][y]=0;
    }
    if(!vis[x][y]&&!vis[x][y+1]&&y<m){
        vis[x][y]=vis[x][y+1]=1;
        dfs(k+1,t^a[x][y]^a[x][y+1]);
        vis[x][y]=vis[x][y+1]=0;
    }
    dfs(k+1,t);
}
int main(){
    cin>>n>>m;
    for(int i=1;i<=n;i++){
        for(int j=1;j<=m;j++){
            cin>>a[i][j];
        }
    }
    ll t=0;
    for(int i=1;i<=n;i++){
        for(int j=1;j<=m;j++){
            t^=a[i][j];
        }
    }
    dfs(1,t);
    cout<<ans<<endl;
    return 0;
}
\`\`\`

# E.Most Valuable Parentheses

---

[原题链接](https://atcoder.jp/contests/abc407/tasks/abc407_e)

### 题意简述

> 给定一个长为$2·n$的序列 $a$ ,要求他匹配任意可能的括号序列，使得对应左括号产生 $a_i$ 贡献而右括号对结果不产生贡献，求序列最大贡献

### 解题思路

> 括号序列有以下性质，对于每个 $2·k-1$ 的位置都必定有k个左括号，第一个位置必定是左括号，从这个性质出发，贪心的选择左括号，每一轮选定一个左括号。对于第 $k$ 轮产生的左括号，他一定是在第 $2·k-1$ 个位置之前。这样枚举 $[1,n]$ $ n $轮，每轮更新可能成为左括号的位置$2·k-1$，$2·k-2$,其中第 $1$ 轮的左括号一定在第 $1$ 个位置。

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
void solve(){
    int n;cin>>n;
    vector<int>a(n<<1|1);
    for(int i=1;i<=(n<<1);i++) cin>>a[i];
    priority_queue<ll>Q;
    ll ans=a[1];
    for(int i=2;i<=n;i++){
        Q.push(a[i*2-1]);
        Q.push(a[i*2-2]);
        ans+=Q.top();
        Q.pop();
    }
    cout<<ans<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc356-e",
    title: "At356 E - Max/Min",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc356/tasks/abc356 e) 给你一个长为 的序列 . 计算 . []",
    date: "2025-05-24",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc356/tasks/abc356_e)

### 题意简述

> 给你一个长为 $N$的序列 $A=(A_1,\\ldots,A_N)$ .  
> 计算 $\\displaystyle \\sum_{i=1}^{N-1}\\sum_{j=i+1}^{N}\\left\\lfloor\\frac{\\max(A_i,A_j)}{\\min(A_i,A_j)}\\right\\rfloor$.  
> []是向下取整的意思

### 解题思路

> 因为$a_i$值域非常的小，只有1e6，考虑桶存，又因为计算整除，考虑调和级数的枚举方案，  
> 具体做法，枚举每个数的倍数，计算 $ \\sum_{s=1}^{N} \\sum_{t=1}^{N} \\left\\lfloor \\frac{A_s}{A_t} \\right\\rfloor$,但是由于对于单个数这样计算的值是 $cnt[n]·cnt[n]$ 实际我们需要的是 $cnt[n]·(cnt[n]-1)/2$ 因此多计算了 $cnt[n]·(cnt[n]+1)/2$,其中$cnt$ 表示某个数的出现次数

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const int N=1e6;
ll cnt[N+1];
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n;cin>>n;
    for(int i=1,x;i<=n;i++) cin>>x,cnt[x]++;
    for(int i=1;i<=N;i++) cnt[i]+=cnt[i-1];
    ll ans=0;
    for(int i=1;i<=N;i++){
        if(cnt[i]-cnt[i-1]==0) continue;
        ll x=cnt[i]-cnt[i-1];
        ans-=x*(x+1)/2;
        for(int j=i;j<=N;j+=i){
            int r=min(j+i-1,N);
            int l=j-1;
            ans+=(cnt[r]-cnt[l])*x*(j/i);
        }
    }
    cout<<ans<<endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc298-e",
    title: "At298 E - Unfair Sugoroku",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc298/tasks/abc298 e) 两个人在数轴上掷骰子玩游戏，A从点a开始",
    date: "2025-05-23",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc298/tasks/abc298_e)

### 题意简述

> 两个人在数轴上掷骰子玩游戏，A从点a开始，B从点b开始。A的骰子有1,2.....p个点，B的骰子有1,2.....q个点，谁先到n点谁就获胜，从A先开始，求A胜利的概率(mod 998244353下逆元表示)。

### 解题思路

> 从最后胜利状态开始考虑，他一定是由前一个状态转移过来，规定 $dp_{ij}$ 表示 $A$ 走到 $i$ 号位置，$B$ 走到 $j$ 号位置，则$dp_{min(i+k,n),min(j+l,n)}=\\sum_{k \\leq p,l \\leq q} dp_{i,j} $,注意取模和枚举顺序即可

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll mod=998244353;
ll q_pow(ll a,ll b){
    ll s=1;
    while(b){
        if(b&1){
            s=s*a%mod;
        }
        b>>=1;
        a=a*a%mod;
    }
    return s;
}
ll inv(ll x){
    return q_pow(x,mod-2);
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,a,b,p,q;
    cin>>n>>a>>b>>p>>q;
    vector<vector<ll> >f(n+1,vector<ll>(n+1) );
    f[a][b]=1;
    for(int i=a;i<n;i++){
        for(int j=b;j<n;j++){
            for(int k=1;k<=p;k++){
                for(int l=1;l<=q;l++){
                    f[min(i+k,n)][min(j+l,n)]=(f[min(i+k,n)][min(j+l,n)]+f[i][j]*inv(p*q%mod)%mod)%mod;
                }
            }
        }
    }
    ll ans=0;
    for(int i=1;i<=n;i++) ans=(ans+f[n][i])%mod;
    cout<<ans<<endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc332-e",
    title: "At332 E - Lucky bag",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc332/tasks/abc332 e) 件商品， 件袋子，满足 ，要求分配没件商",
    date: "2025-05-21",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc332/tasks/abc332_e)

### 题意简述

> $n$ 件商品，$m$ 件袋子，满足$n \\geq m$，要求分配没件商品到袋子里，袋子里可以没有物品或多个物品，但没件商品分配到一个袋子且仅分配一个袋子。求m个袋子中所有分配方案中物品最小化极差的极差

### 解题思路1

> 注意到方差的式子可以化简到$V=\\frac{D·\\sum_{i=1}^D {x_i^2}+({\\sum_{i=1}^D {x_i}})^2 }{D·D}$  
> 充分发挥人类智慧，（随机化算法+贪心思路）发现$({\\sum_{i=1}^D {x_i}})^2$其实是定值序列和的平方，那么我们只需要在给定时间范围内求$\\sum_{i=1}^D {x_i^2}$，我们不断枚举排列顺序，贪心加入每个最小的袋子，计算最小化$\\sum_{i=1}^D {x_i^2}$。  
> 最多进行4e6*15*15=9e8次操作，对atcoder神机2s时限的情况下完全不成问题  
> 使用std::shuffle枚举加入顺序

### AC code1

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,m;cin>>n>>m;
    vector<int>a(n);
    ll sum=0;
    for(auto &x:a) cin>>x,sum+=x;
    mt19937 rnd(0xab8d5f6);
    ll minl=4e18;
    auto check=[&]() ->ll {
        vector<ll>b(m);
        for(auto &x:a) *min_element(b.begin(),b.end())+=x;
        ll ans=0;
        for(auto &x:b) ans+=x*x;
        return ans;
    };
    for(int i=0;i<=4e6+10;i++){
        shuffle(a.begin(),a.end(),rnd);
        minl=min(minl,check());
    }
    cout<<fixed<<setprecision(15)<<(minl*m-sum*sum)*1.00/(m*m)<<endl;
    return 0;
}
\`\`\`

### 解题思路2

> 状压dp,考虑枚举前i个袋子已经的状态j选择的最小平方和，转移方程为  
> $dp_{i,j}=min(dp_{i,j},dp_{i-1,k}+dp_{1,k\\oplus j})(k \\subseteq j) $,单独考虑每个物品时，考虑有三种状态，单独在 $j$ 中存在，在 $j$ 和 $k$ 中存在，不在 $j$ 也不在 $k$ 中存在，所以物品共有 $3^n$ 中状态，合计复杂度 $O(D·3^n)$

### AC code2

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,d;cin>>n>>d;
    vector<ll>s(1<<n|1);
    for(int i=0,x;i<n;i++){
        cin>>x;
        for(int j=0;j<(1<<n);j++){
            if(j>>i&1) s[j]+=x;
        }
    }
    for(int i=0;i<(1<<n);i++) s[i]*=s[i];
    vector<vector<ll> >f(d+1,vector<ll>(1<<n|1));
    for(int i=1;i<(1<<n);i++) f[0][i]=1e18;
    for(int i=1;i<=d;i++){
        for(int j=0;j<(1<<n);j++){
            f[i][j]=s[j];
            for(int k=j;k;k=(j&k-1)){
                f[i][j]=min(f[i][j],f[i-1][k]+s[j^k]);
            }
        }
    }
    cout<<fixed<<setprecision(15)<<1.0L*(f[d][(1<<n)-1]*d-s[(1<<n)-1])/(d*d);
    cout<<endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc364-e",
    title: "At364 E.Maximum Glutton",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc364/tasks/abc364 e) 有n道菜，每道菜有两种属性，酸度和甜度，",
    date: "2025-05-19",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc364/tasks/abc364_e)

### 题意简述

> 有n道菜，每道菜有两种属性，酸度和甜度，现要求尽可能多的吃菜，当当前酸度超过最大承受酸度x或当前甜度超过最大承受甜度时不在能够吃菜。当n最大取80，x，y最大取10000的时候最多可以吃的菜数量

### 解题思路

> 直接来看考虑二维费用dp,定义状态在枚举到第i个状态下产生j的甜度和k的酸度最大吃的菜的数量  
> 酸度数组记作a,甜度数组记作b，则我们有$f[i][j][k]=min(f[i][j][k],f[i-1][j-a[i]][k-b[i]]+1)$，简单分析一下发现时空复杂度高达$O(n·x·y)$,1s肯定跑不了80亿，考虑优化，交换一维酸度和当前吃的菜的数量，我们定义在枚举i个状态，吃了j判菜，产生k的甜度下最大的酸度,那么我们有$f[i][j][k]=min(f[i-1][j][k],f[i-1][j-1][k-a[i]]+b[i])$

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,x,y;cin>>n>>x>>y;
    vector<int>a(n+1),b(n+1);
    vector f(n+1,vector<vector<ll> >(n+1,vector<ll>(x+1,INT_MAX)));
    for(int i=0;i<=n;i++) f[i][0][0]=0;
    for(int i=1;i<=n;i++) cin>>a[i]>>b[i];
    for(int i=1;i<=n;i++){
        for(int j=1;j<=i;j++){
            for(int k=0;k<=x;k++){
                if(k>=a[i]) f[i][j][k]=min(f[i][j][k],f[i-1][j-1][k-a[i]]+b[i]);
                f[i][j][k]=min(f[i][j][k],f[i-1][j][k]);
            }
        }
    }
    ll ans=0;
    for(int i=0;i<=n;i++){
        for(int j=0;j<=x;j++){
            if(f[n][i][j]<=y) ans=max(ans,1LL*min(i+1,n));
        }
    }
    cout<<ans<<endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc338-d",
    title: "At338 D - Island Tour",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc338/tasks/abc338 d) 给定一个长度为n的( )序列， , ，每",
    date: "2025-05-18",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `---

[原题链接](https://atcoder.jp/contests/abc338/tasks/abc338_d)

### 题意概述

> 给定一个长度为n的($n\\geq 3$)序列，$a_i与a_{i+1}之间连一条边(i < n)$,$a_n与a_1之间连一条边$，每条边的长度是1,现给定长为m的点集合序列b，求可以任意删除一条边的情况下按照b的移动顺序经过的总路程S。

### 解题思路

> 注意到，序列有以下几个性质  
> 1.没有删除边前，序列元素形成一个环。  
> 2.没有删除边前，每次从$b_i 到 b_{i+1}$有两种代价的方式，  
> 一种是直接从小边走向大边，消耗$s1=|b_i-b_{i+1}|$的代价，  
> 另一种是小边绕一圈，消耗$s2=|n-(b_i-b_{i+1})|$的代价。  
> 3.删除边后，每个点走向另一个点只有一种方案，相当于每次走边在没有删边的基础上多消耗了$|s1-s2|$的代价。  
> 4.那么我们要解决的问题就转化到了$总代价=删边前总代价和+加上删边后多的代价之和$  
> 删边前的总代价直接对两种走边方式取最大值即可，删边后多走的代价可以使用差分数组和前缀和还原的思想统计

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll inf=1e18;
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,m;cin>>n>>m;
    vector<int>a(m+1);
    vector<ll>d(n+2);
    ll ans=0;
    for(int i=1;i<=m;i++) cin>>a[i];
    for(int i=1;i<m;i++){
        int u=a[i],v=a[i+1];
        if(u>v) swap(u,v);
        ll rt1=v-u,rt2=n-rt1;
        if(rt1<rt2){
            d[u]+=rt2-rt1,
            d[v]-=rt2-rt1;
        }
        else{
            d[v]+=rt1-rt2;
            d[u]-=rt1-rt2;
            d[1]+=rt1-rt2;
        }
        ans+=min(rt1,rt2);
    }
    for(int i=1;i<=n;i++) d[i]+=d[i-1];
    cout<<ans+*min_element(d.begin()+1,d.begin()+1+n)<<endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc360-e",
    title: "At360 E - Random Swaps of Balls",
    excerpt: "有 个白球和一个黑球。这些 球排列成一排，黑球最初位于最左边的位置。 高桥正好要进行下面的操作 次。 在 和 之间均匀随机地选择一个整数，包括两次。假设 和",
    date: "2025-05-17",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `#### 问题陈述

> 有 $N - 1$ 个白球和一个黑球。这些 $N$ 球排列成一排，黑球最初位于最左边的位置。
>
> 高桥正好要进行下面的操作 $K$ 次。
>
> - 在 $1$ 和 $N$ 之间均匀随机地选择一个整数，包括两次。假设 $a$ 和 $b$ 是所选的整数。如果是 $a \\neq b$ , 从左边开始交换 $a$ -th 和 $b$ -th 两个球。
>
> 经过 $K$ 次操作后，让黑球位于左边第 $x$ 个位置。求 $x$ 的期望值，取模 $998244353$ 。
>
> 模数 $998244353$ 的期望值是多少？可以证明所求的期望值总是有理数。此外，在本题的限制条件下，还可以证明如果用不可约分数 $\\frac{P}{Q}$ 表示这个值，那么就是 $Q \\not \\equiv 0 \\pmod{998244353}$ 。因此，存在一个唯一的整数 $R$ ，使得 $R \\times Q \\equiv P \\pmod{998244353}$, $0 \\leq R < 998244353 $ 。报告这个 $R$ .

### 样例输入 1

> 2 1

### 样例输出 1

> 499122178

经过一次操作后，黑球位于左起第 1 个位置和第 2 个位置的概率都是 $\\displaystyle \\frac{1}{2}$ 。因此，期望值为 $\\displaystyle \\frac{3}{2}$ 。

### 解题思路

> 记每一位是黑球的概率为$p_i$，期望可以用$\\sum\\limits_{i=1}^{n}i·p_i$表示，由于在k次转移后黑球在1号位的概率是特殊的，而所有黑球不在一号位的概率是相等的$(p_2=p_3=p_4=...p_n)$,那我们就可以使用一个较为暴力的转移计算最终黑球在1号位置和在其他位置的概率，最终期望计算为$E=1·p_1+\\sum\\limits_{i=2}^{n}i·p_i$  
> 利用等差数列求和的性质化简后$E=1·p_1+(1-p_1)·(2+n)/2$  
> 暴力转移如下，  
> 记当前在1号概率作$p$,当前不在1号概率作$q$，  
> 记上一位在1号概率作$pre_p$,当前不在1号概率作$pre_q$，  
> 则有
>
> $$
\\begin{cases}
p_0 = 1  & \\quad \\text i = 0\\\\
q_0 = 0  & \\quad \\text i = 0\\\\
p_i = \\text{pre}_p \\cdot \\left( \\frac{(n-1)(n-1) + 1 \\cdot 1}{n \\cdot n} \\right) + \\text{pre}_q \\cdot \\left( \\frac{2}{n \\cdot n} \\right) & \\quad \\text i > 0 \\\\
q_i = \\text{pre}_p \\cdot \\left( \\frac{2(n-1) \\cdot 1}{n \\cdot n} \\right) + \\text{pre}_q \\cdot \\left( \\frac{n \\cdot n - 2}{n \\cdot n} \\right) & \\quad \\text i > 0 \\\\
\\end{cases}
$$
>
> 注意维护取模998244353暴力转移就好了，复杂度O(k)

### AC code

\`\`\`cpp
//https://atcoder.jp/contests/abc360/tasks/abc360_e
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll mod=998244353;
ll q_pow(ll a, ll b) {
    ll s = 1;
    while (b) {
        if (b & 1) {
            s = s * a % mod;
        }
        a = a * a % mod;
        b >>= 1;
    }
    return s;
}

ll inv(ll x) {
    return q_pow(x, mod - 2);
}//乘法逆元

int main() {
    cin.tie(0)->ios::sync_with_stdio(false);
    ll n, k; cin >> n >> k;
    
    ll _no = 0, _yes = 1;

    ll yes_to_no = (n % mod - 1) * 2 % mod * inv(n % mod * n % mod) % mod; //移走的概率
    ll yes_to_yes = (n * n % mod - n * 2 % mod + 2 + mod) % mod * inv(n % mod * n % mod) % mod; //保留在原地的概率
    ll no_to_yes = 2 * inv(n % mod * n % mod) % mod; //移走到1的概率
    ll no_to_no = (n * n % mod - 2 + mod) % mod * inv(n % mod * n % mod) % mod; //保留no的概率

    for (int i = 1; i <= k; i++) {
        ll no = (_yes * yes_to_no % mod + _no * no_to_no % mod) % mod;
        ll yes = (_no * no_to_yes % mod + _yes * yes_to_yes % mod) % mod;
        _no = no, _yes = yes;
    }//进行k次概率转移

    ll E = (_no * (2LL + n) % mod * inv(2LL) % mod + _yes * 1LL) % mod; //计算最终期望
    cout << E << endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "cf-1020",
    title: "Codeforces Round 1020 (Div. 3)DEFG1",
    excerpt: "给你两个序列a,b,其中保证a的长度 大于b的长度 ，要求从a左往右查询匹配b从左往右每一位的元素，当且仅当 可以正常匹配，现在允许一种操作，选择b数组中的",
    date: "2025-04-26",
    category: "codeforces",
    tags: ["Codeforces", "题解"],
    math: true,
    body: `## D. Flower Boy

### 题意

> 给你两个序列a,b,其中保证a的长度 $n$ 大于b的长度 $m$ ，要求从a左往右查询匹配b从左往右每一位的元素，当且仅当$ a_i >= b_j $可以正常匹配，现在允许一种操作，选择b数组中的一个数,消耗这个数大小的价值复制到a中任意位置，要求在最多进行一次以上操作后可以让b的每一位匹配到a的 $m$ 个位置，如果可以输出消耗的价值大小，不可以输出-1.

### 思路

> 因为合法匹配b序列中最多只有一位不满足，显然有最小的价值肯定是0或者b中的一位元素，  
> 考虑枚举这个可行位置，然后对每个可行位置取最小值。  
> 那么难点来了，如何枚举，直接暴力的话，假定复制这个位置到a中pos位，则这个位置前面的每一位与a中小于pos的位置匹配，后每一位也与a中大于pos任意位匹配。这样自然而然可以想到前后缀维护b中可行的复制位置

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll inf=1e18;
void solve(){
    int n,m;cin>>n>>m;
    vector<ll>a(n+1),b(m+1);
    vector<ll>pre(n+1),suf(n+2);
    for(int i=1;i<=n;i++) cin>>a[i];
    for(int i=1;i<=m;i++) cin>>b[i];
    int j=1;
    for(int i=1;i<=n;i++){
        if(a[i]>=b[j]){
            pre[i]++;
            j++;
        }
        pre[i]+=pre[i-1];
    }
    j=m;
    for(int i=n;i>=1;i--){
        if(a[i]>=b[j]){
            suf[i]++;
            j--;
        }
        suf[i]+=suf[i+1];
    }
    ll ans=inf;
    for(int i=1;i<=n+1;i++){
        if(pre[i-1]+suf[i]>=m) ans=0;
        else if(pre[i-1]+suf[i]==m-1) ans=min(ans,b[pre[i-1]+1]);
    }
    if(ans==inf) ans=-1;
    cout<<ans<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\`

## E. Wolf

### 题意

> 给你一个长为n的排列和q组询问  
> 每组询问满足以下格式  
> $l,r,k$  
> 表示对l到r区间使用一次二分查找，想要查找的元素是k元素  
> 但由于排列不一定满足单调性，并且[l,r]区间不一定含有k所以二分查找不一定能找到合法的位置,所以允许你通过交换排列中任意两个不是待查找数的位置的操作使得二分查找的结果是k，可行输出最小操作次数，不可行输出-1

### 思路

> 对一个区间进行二分查找，首先如果这个数不在这个区间中那么一定是找不到的，因为题目允许的交换操作不可以对他使用.排列中每个数对应的位置记作$P(i)$,那么每次二分操作一定是从$[(l+r)/2]$开始不断逼近$P(k)$的，只需要记录二分到$P(K)$的左移步数(要几个比K大的数)和右移步数(要几个比K小的数)，以及实际右移但是需左移位置个数和实际左移但是右移位置个数，  
> 最终合法性通过总左移个数小于等于比K大的数的个数，总右移个数小于等于比K小的数的个数检验，  
> 而操作次数的最小化max(需要左移但是进行右移步数，需要右移但是左移步数)·2即可

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll inf=1e18;
vector<int>a,p;
void solve(){
    int n,q;cin>>n>>q;
    a.resize(n+1),p.resize(n+1);
    for(int i=1;i<=n;i++) cin>>a[i],p[a[i]]=i;
    auto check=[&](int l,int r,int k){
        if(p[k]>r||p[k]<l) return -1;
        int sma=0,big=0;
        int tot_sma=0,tot_big=0;
        while(l<=r){
            int mid=l+r>>1;
            if(a[mid]==k) break;
            if(a[mid]>k){//准备前往左边
                if(p[k]<mid) r=mid-1,tot_big++;//确实在左边
                else sma++,l=mid+1,tot_sma++;//并非
            }
            else if(a[mid]<k){//准备前往右边
                if(p[k]>mid) l=mid+1,tot_sma++;//确实在右边
                else big++,r=mid-1,tot_big++;//并非
            }
        }
        if(tot_sma>=k||tot_big>n-k) return -1;
        return max(sma,big)*2;
    };
    for(int i=1;i<=q;i++){
        int l,r,k;
        cin>>l>>r>>k;
        cout<<check(l,r,k)<<" ";
    }
    cout<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\`

## F. Goblin

### 题意

> 给你一个长为n的01串，对01串的每一位单独进行取反操作可以得到新的n个不同01串  
> 现在按顺序排列这n个01串形成1个n·n的01矩阵，求01矩阵中最大全0联通块的大小

### 思路

> 逐位考虑，  
> 当前第i位如果是0生成的列是一个仅有第i行是1其余全0的列  
> 当前第i位如果是0生成的列是一个仅有第i行是0其余全1的列  
> 想要求解矩阵中最大0块的大小，考虑把第i行上，第i行，第i行下的行进行拆分  
> 考虑动态规划，从第一列逐列转移到最后一列每种情况最大联通0块的数量  
> 定义状态，  
> $当第i位是0时
 \\begin{cases}
  f[i][0] =f[i-1][0] +f[i-1][1]+(i-1) & \\text{第i行之上0块个数}  \\\\
  f[i][1] =0 & \\text{第i行的0块所在个数}\\\\
  f[i][2] =f[i-1][1]+(n-i) & \\text{第i行之下0块个数}
\\end{cases}$  
> $当第i位是1时
 \\begin{cases}
  f[i][0] = f[i][2] =0 & \\text{第i行之上0块个数}  \\\\
  f[i][1] = f[i-1][2]+1 & \\text{第i行的0块所在个数}
\\end{cases}$  
> 最后动态规划从1到n逐列遍历，枚举每一列0联通块极大值，最后输出答案即可

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll inf=1e18;
void solve(){
    int n;string s;
    cin>>n>>s;
    s="&"+s;
    vector f(n+1,vector<ll>(3));
    ll ans=0;
    for(int i=1;i<=n;i++){
        if(s[i]=='0'){
            f[i][0]=f[i-1][0]+f[i-1][1]+i-1;
            f[i][2]=f[i-1][2]+n-i;
        }
        else if(s[i]=='1'){
            f[i][1]=f[i-1][2]+1;
        }
        ans=max({ans,f[i][0],f[i][1],f[i][2]});
    }
    cout<<ans<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\`

## G1. Baudelaire (easy version)

### 题意

> 给你一棵树，不告诉你根节点，你现在可以对程序使用两种询问，询问一，输出"? 1 n ",接着输出 n个节点，程序会返回给你询问的每个节点到根节点最短路径权值和的和，询问二，选择任意节点u，然后输出"? 2 u",翻转该节点的权值。注意该操作是持久的，会影响程序输出的结果.这是easy版本，保证本题一定是以1为中心的菊花图，但不一定保证1是本题的根节点.同时题目保证每个节点权值一定是1或-1  
> 要求：两种询问总和不超过n+100给出结果，以"! "为格式,输出n个节点最后权值，否则WA了你

### 思路

> 交互题，由于本题菊花的性质，考虑对菊花中心首先进行询问然后分类讨论，  
> 大体有以下3种情况，
>
> 1.菊花中心就是根节点，交互程序一定会返回一个绝对值为1的答案  
> 2.菊花中心不是根节点，交互程序返回了一个绝对值为2的答案  
> 3.菊花中心不是根节点，交互程序返回了一个绝对值为0的答案
>
> 对于第1种情况直接询问剩下节点的获得的答案减去1号节点权值就是每个节点的权值.  
> 对于第2种情况直接翻转1号节点的权值，然后每个非根节点到根节点的路径权值保证只有自己的权值有效，而一号节点权值直接用原先1号点权值到根节点权值/2取相反数即可.  
> 对于第3种情况直接询问每个节点到根节点的权值，记录就是答案，然后反转1号节点权值，记录1号权值等于节点到根节点权值/2.

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
typedef long long ll;
const ll inf=1e18;
const int N=2e5+10;
vector<int>G[N];
void solve(){
    int n;cin>>n;
    int x,y;
    for(int i=1;i<n;i++){
        cin>>x>>y;
        G[x].push_back(y),G[y].push_back(x);
    }
    auto ask=[&](const int &u) ->int {
        int x;
        cout<<"? 1 1 "<<u<<endl;
        cin>>x;
        cout<<endl;
        return x;
    };
    auto flip=[&](const int &u) ->void {
        cout<<"? 2 "<<u<<endl;
    };
    vector<int>res(n+1);
    int r1=ask(1);
    if(abs(r1)==1){
        res[1]=r1;
        for(int i=2;i<=n;i++) res[i]=ask(i)-r1;
    }
    else if(abs(r1)==2){
        res[1]=-r1/2;
        flip(1);
        for(int i=2;i<=n;i++) res[i]=ask(i);
    }
    else if(r1==0){
        for(int i=2;i<=n;i++) res[i]=ask(i);
        flip(1);
        res[1]=ask(1)/2;
    }
    cout<<"!";
    for(int i=1;i<=n;i++) cout<<" "<<res[i];
    cout<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\``,
  },
  {
    slug: "cf-900",
    title: "Codeforces Round 900 (Div. 3)",
    excerpt: "[原题链接](https://codeforces.com/contest/1878/problem/D) Problem Statement You ar",
    date: "2025-04-23",
    category: "codeforces",
    tags: ["Codeforces", "题解"],
    math: true,
    body: `## D. Reverse Madness?

[原题链接](https://codeforces.com/contest/1878/problem/D)  
**Problem Statement**

> You are given a string $s$ of length $n$, containing lowercase Latin letters.
>
> Next you will be given a positive integer $k$ and two arrays, $l$ and $r$ of length $k$.
>
> It is guaranteed that the following conditions hold for these 2 arrays:
>
> - $l_1 = 1$;
> - $r_k = n$;
> - $l_i \\le r_i$, for each positive integer $i$ such that $1 \\le i \\le k$;
> - $l_i = r_{i-1}+1$, for each positive integer $i$ such that $2 \\le i \\le k$;
>
> Now you will be given a positive integer $q$ which represents the number of modifications you need to do on $s$.
>
> Each modification is defined with one positive integer $x$:
>
> - Find an index $i$ such that $l_i \\le x \\le r_i$ (notice that such $i$ is unique).
> - Let $a=\\min(x, r_i+l_i-x)$ and let $b=\\max(x, r_i+l_i-x)$.
> - Reverse the substring of $s$ from index $a$ to index $b$.
>
> Reversing the substring $[a, b]$ of a string $s$ means to make $s$ equal to $s_1, s_2, \\dots, s_{a-1},\\ s_b, s_{b-1}, \\dots, s_{a+1}, s_a,\\ s_{b+1}, s_{b+2}, \\dots, s_{n-1}, s_n$.
>
> Print $s$ after the last modification is finished.

**解题思路**

> 二分查找每一个x对应的下标i，记录L = min( l + r - x ,x )，R = max( l + r - x ,x ),观察到每一个翻转都是独立在不同区间的，即不存在两个相交的翻转，那么考虑记录1到n每一个点翻转次数，奇数次翻转，偶数次不翻转，翻转次数可以考虑差分记录a[L]--,a[R+1]++,然后进行一次前缀和还原。

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll inf=1e18;
void solve(){
    int n,k;string s;cin>>n>>k>>s;
    vector<int>a(n+2);
    vector<char>f(n+1);
    vector<int>_l(k+1),_r(k+1);
    for(int i=1;i<=k;i++) cin>>_l[i];
    for(int i=1;i<=k;i++) cin>>_r[i];
    int m;cin>>m;
    for(int i=1,_x;i<=m;i++) {
        cin>>_x;
        int ls=1,rs=k;
        while(ls<=rs){
            int mid=ls+rs>>1;
            if(_l[mid]<=_x) ls=mid+1;
            else rs=mid-1;
        }
        int L=min(_l[ls-1]+_r[ls-1]-_x,_x),R=max(_l[ls-1]+_r[ls-1]-_x,_x);
        a[L]++,a[R+1]--;
    }
    for(int i=1;i<=n;i++) a[i]+=a[i-1];
    int tx=0;
    for(int i=1;i<=n;i++){
        if(a[i]&1LL){
            if(f[i]) continue;
            int ls=1,rs=k;
            while(ls<=rs){
                int mid=ls+rs>>1;
                if(_l[mid]<=i) ls=mid+1;
                else rs=mid-1;
            }
            int len=(_r[ls-1]+_l[ls-1]);
            int ri=(len-i);
            swap(s[i-1],s[ri-1]);
            f[ri]=1;
        }
    }
    cout<<s<<endl;
}   
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\`

## E. Iva & Pav

[原题链接](https://codeforces.com/contest/1878/problem/E)  
**Problem Statement**

> Iva and Pav are a famous Serbian competitive programming couple. In Serbia, they call Pav "papuca" and that's why he will make all of Iva's wishes come true.
>
> Iva gave Pav an array $a$ of $n$ elements.
>
> Let's define $f(l, r) = a_l \\ \\& \\ a_{l+1} \\ \\& \\dots \\& \\ a_r$ (here $\\&$ denotes the [bitwise AND operation](http://tiny.cc/bitwise_and)).
>
> **Note that** $f(l, r)$ **is not defined when** $l > r$.
>
> Iva also gave Pav $q$ queries.
>
> Each query consists of 2 numbers, $k$ and $l$, and she wants Pav to find the largest index $r$ ($l \\le r \\le n$), such that $f(l, r) \\ge k$.
>
> Pav wants to solve this problem fast because he doesn't want to upset Iva. He needs your help.

**解题思路**

> 简要概括一下题意，给定一个序列，给你q组询问，每组询问丢给你左端点l和一个值k，要你求最大的r满足在这个序列中，从l到r连续按位与之后大于等于k  
> 一个比较显然的思路是二分，因为肯定存在某一位k是恰好满足，而k+1不满足，这很单调，  
> 又因为这是位运算，所以拆位考虑。对每一位i单独考虑，想要在当前位连续未与操作出1，当且仅当这一位在l到r上都是1，那我可以用一个前缀数组pre记录从1到这一位上1的个数,当$pre[r]-pre[l-1]=r-l+1$时,对结果产生2$^{i}$的价值。

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll inf=1e18;
void solve(){
    int n;cin>>n;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    vector f(n+1,vector<int>(31));
    for(int i=1;i<=n;i++){
        for(int j=0;j<31;j++){
            if(a[i]>>j&1) f[i][j]++;
        }
    }
    for(int i=1;i<=n;i++) for(int j=0;j<31;j++) f[i][j]+=f[i-1][j];
    int q;cin>>q;
    auto isok=[&](int l,int mid,ll k)->bool{
        vector<int>bit(31);
        for(int j=0;j<31;j++) bit[j]=f[mid][j]-f[l-1][j];
        ll ans=0;
        for(int j=0;j<31;j++) if(bit[j]==mid-l+1) ans+=(1LL<<j);
        return ans>=k;
    };
    for(int i=1;i<=q;i++){
        int l;ll k;cin>>l>>k;
        if(a[l]<k) {cout<<-1<<' ';continue;}
        int ls=l,rs=n;
        while(ls<=rs){
            int mid=ls+rs>>1;
            if(isok(l,mid,k)) ls=mid+1;
            else rs=mid-1;
        }
        cout<<rs<<' ';
    }
    cout<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\`

**解题思路2**

> 想要找到最大满足的r，考虑用一种数据结构进行维护，存储l到r连续位与的值，  
> 因为对某一位进行重复位与操作不会影响实际的结果，所以可以直接用st表记录从l到r位置连续位与的值  
> 查询时从x初始化为2$^{31}$-1，从高位开始贪心的查询，在满足当前i>=l&&i+(1<<len)-1<=r的情况下尽可能跳到较高的位置，x同时位与st表的值。

### AC code2

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll inf=1e18;
void solve(){
    int n;cin>>n;
    vector a(20,vector<int>(n+1));
    for(int i=1;i<=n;i++) cin>>a[0][i];
    int len=__lg(n);
    for(int i=1;i<=len;i++){
        for(int j=1;j<=n-(1<<i)+1;j++){
            a[i][j]=a[i-1][j]&a[i-1][j+(1<<i-1)];
        }
    }
    auto query=[&](int l,int k){
        int r=l,x=((1LL<<31)-1);
        for(int i=__lg(n);~i;i--){
            if(r+(1LL<<i)-1<=n&&(x&a[i][r])>=k) x&=a[i][r],r+=(1LL<<i);
        }
        cout<<r-1<<' ';
    };
    int q;cin>>q;
    for(int i=1,l,k;i<=q;i++){
        cin>>l>>k;
        if(a[0][l]<k) {cout<<-1<<" ";continue;}
        query(l,k);
    }
    cout<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\`

## F. Vasilije Loves Number Theory

[原题链接](https://codeforces.com/contest/1878/problem/F)

**Problem Statement**

> Vasilije is a smart student and his discrete mathematics teacher Sonja taught him number theory very well.
>
> He gave Ognjen a positive integer $n$.
>
> Denote $d(n)$ as the number of positive integer divisors of $n$, and denote $gcd(a, b)$ as the largest integer $g$ such that $a$ is divisible by $g$ and $b$ is divisible by $g$.
>
> After that, he gave Ognjen $q$ queries, and there are $2$ types of queries.
>
> - $1$, $x$ — set $n$ to $n \\cdot x$, and then answer the following question: does there exist a positive integer $a$ such that $gcd(a, n) = 1$, and $d(n \\cdot a) = n$?
> - $2$ — reset $n$ to its initial value (before any queries).
>
> Note that $n$ **does not** get back to its initial value after the **type 1** query.
>
> Since Ognjen is afraid of number theory, Vasilije promised him that **after each query**, $d(n) \\le 10^9$, however, even with that constraint, he still needs your help with this problem.

**解题思路**

> 根据质因数唯一分解定理，,作$f(x,p)$为对 x 来说每个因子p出现的最大次数，则有 $d(n)=\\prod_{n|p,p \\in prime }^n f(n，p)+1 $ ,因为$gcd(a,n)=1$,所以不存在一个质数p使得$f(a,p) \\neq 0$时,$f(n,p) \\neq 0$，  
> 所以当且仅当 $d(n·a)=d(n)·d(a)$ ,即 $n=d(n)·d(a)$时是YES,需要维护的数即$n$和$d(n)$,判断 $d(n)|n$ 是否成立即可,考虑存储每个因子，利用快速幂和简单循环还原出 $d(n)=\\prod_{n|p,p \\in prime }^n f(n，p)+1 $ 和 $n=\\prod_{n|p,p \\in prime }^n $p$^{f(n，p)}$ 即可.

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const ll inf=1e18;
ll q_pow(ll a,ll b,ll mod){
    ll s=1;
    while(b){
        if(b&1){
            s=s*a%mod;
        }
        a=a*a%mod;
        b>>=1;
    }
    return s;
}
void solve(){
    ll n;int q;cin>>n>>q;
    map<int,int>mp,premp;
    for(int i=2;i<=sqrtl(n);i++){
        while(n%i==0){ n/=i;++mp[i];} 
    }
    if(n>1) ++mp[n];
    premp=mp;
    for(int i=1,op;i<=q;i++){
        cin>>op;
        if(op==1){
            int x;cin>>x;
            for(int i=2;i<=sqrtl(x);i++){
                while(x%i==0) x/=i,++mp[i];
            }
            if(x>1) ++mp[x];
            ll ans=1,nx=1;
            for(auto &[a,b]:mp) ans=ans*(b+1LL);
            for(auto &[a,b]:mp) nx=nx*q_pow(a,b,ans)%ans;
            if(nx%ans) cout<<"NO"<<endl;
            else cout<<"YES"<<endl;
        }
        else if(op==2) mp=premp;
    }
    cout<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T=1;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\``,
  },
  {
    slug: "cf-1634b",
    title: "CF1634 B. Fortune Telling",
    excerpt: "Haha, try to solve this, SelectorUnlimited! — antontrygubO o Your friends Alic",
    date: "2025-04-21",
    category: "codeforces",
    tags: ["Codeforces", "题解"],
    math: true,
    body: `## B. Fortune Telling

Haha, try to solve this, SelectorUnlimited!

— antontrygubO_o

> Your friends Alice and Bob practice fortune telling.
>
> Fortune telling is performed as follows. There is a well-known array $a$ of $n$ non-negative integers indexed from $1$ to $n$. The tellee starts with some non-negative number $d$ and performs one of the two operations for each $i = 1, 2, \\ldots, n$, **in the increasing order of $i$**. The possible operations are:
>
> - replace their current number $d$ with $d + a_i$
> - replace their current number $d$ with $d \\oplus a_i$ (hereinafter $\\oplus$ denotes the [bitwise XOR operation](https://oi-wiki.org/math/bit/))
>
> Notice that the chosen operation may be different for different $i$ and for different tellees.
>
> One time, Alice decided to start with $d = x$ and Bob started with $d = x + 3$. Each of them performed fortune telling and got a particular number in the end. Notice that the friends chose operations independently of each other, that is, they could apply different operations for the same $i$.
>
> You learnt that either Alice or Bob ended up with number $y$ in the end, but you don't know whose of the two it was. Given the numbers Alice and Bob started with and $y$, find out who (Alice or Bob) could get the number $y$ after performing the operations. It is guaranteed that on the jury tests, **exactly one** of your friends could have actually gotten that number.

**Input**

> On the first line of the input, you are given one number $t$ ($1 \\le t \\le 10^4$) — the number of test cases. The following $2 \\cdot t$ lines contain test cases.
>
> The first line of each test case contains three numbers $n$, $x$, $y$ ($1 \\le n \\le 10^5$, $0 \\le x \\le 10^9$, $0 \\le y \\le 10^{15}$) — the length of array $a$, Alice's initial number (Bob's initial number is therefore $x+3$), and the number that one of the two friends got in the end.
>
> The second line of each test case contains $n$ numbers — the array $a$ ($0 \\le a_i \\le 10^9$).
>
> It is guaranteed that the sum of $n$ over all test cases does not exceed $10^5$.

**Output**

> For each test case, print the name of the friend who could get the number $y$: "Alice" or "Bob".

**Sample Input**

> 4  
> 1 7 9  
> 2  
> 2 0 2  
> 1 3  
> 4 0 1  
> 1 2 3 4  
> 2 1000000000 3000000000  
> 1000000000 1000000000

**Sample Output**

> Alice  
> Alice  
> Bob  
> Alice

**Note**

> In the first test case, Alice could get $9$ using the following operations: $7 + 2 = 9$.
>
> In the second test case, Alice could get $2$ using this operations: $(0 + 1) \\oplus 3 = 2$.
>
> In the third test case, Bob started with $x+3 = 0+3=3$ and could get $1$ this way: $(((3 + 1) + 2) \\oplus 3) \\oplus 4 = 1$.

**思路**

> 异或运算有一个极其重要的性质，$\\boxed{A + B =(A \\oplus B) + 2(A \\& B)}$,  
> 借此可以推出$A+B$与$A \\oplus B$是同余的，即$\\boxed{A + B \\equiv A \\oplus B \\pmod{2}}$而$x$和$x+3$是不同奇偶性的，  
> 那么把整串加到x上判断与y的奇偶性就可以知道是Alice还是Bob了.

​

**AC Code**

\`\`\`cpp
void solve(){
    int n;cin>>n;
    ll x,y;cin>>x>>y;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    for(int i=1;i<=n;i++) a[i]^=a[i-1];
    cout<<(((x^a[n])%2==y%2)?"Alice":"Bob")<<endl;
}
\`\`\``,
  },
  {
    slug: "gplt-l1-110",
    title: "GPLT L1-110 这不是字符串题",
    excerpt: "L1 110（这不是字符串题） [原题链接](https://pintia.cn/problem sets/994805046380707840/exam/",
    date: "2025-04-20",
    category: "contest",
    tags: ["GPLT", "题解"],
    body: `### **题目编号**

L1-110（这不是字符串题）

---

[原题链接](https://pintia.cn/problem-sets/994805046380707840/exam/problems/type/7?problemSetProblemId=1913922872972247045&page=1)

### **题目内容**

> 小特需要对一个正整数序列进行 M 次操作，操作类型包括：
>
> 1. **查找替换**：查找连续子序列并替换为指定序列（仅替换第一个匹配项）。
> 2. **插入平均数**：在相邻和为偶数的数字间插入平均数。
> 3. **区间翻转**：翻转指定区间内的子序列。
>
> 最终输出操作后的序列。

---

### **输入格式**

> 1. 第一行输入两个正整数 \`N, M\`（1 ≤ N, M ≤ 10³），表示初始序列长度和操作次数。
> 2. 第二行输入 \`N\` 个正整数 \`A_i\`（1 ≤ A_i ≤ 26），表示初始序列。
> 3. 后续 \`M\` 部分为操作描述：
>
> - **操作1**：  
>   - 第二行输入 \`L1\` 和 \`L1\` 个正整数，表示需查找的序列。  
>   - 第三行输入 \`L2\` 和 \`L2\` 个正整数，表示替换后的序列。
> - **操作2**：无额外输入。
> - **操作3**：第二行输入两个正整数 \`l, r\`（1 ≤ l ≤ r ≤ 当前序列长度），表示需翻转的区间。

---

### **输出格式**

> 输出最终序列，数字间用空格分隔，末尾无多余空格。

---

### **输入样例**

> 39 5  
> 14 9 2 21 8 21 9 10 21 5 4 5 26 8 5 26 8 5 14 4 5 2 21 19 8 9 26 9 6 21 3 8 21 1 14 20 9 2 1  
> 1  
> 3 26 8 5  
> 2 14 1  
> 3  
> 37 38  
> 1  
> 11 26 9 6 21 3 8 21 1 14 20 9  
> 14 1 2 3 4 5 6 7 8 9 10 11 12 13 14  
> 2  
> 3  
> 2 40

---

### **输出样例**

> 14 9 8 7 6 5 4 3 2 1 5 9 8 19 20 21 2 5 4 9 14 5 8 17 26 1 14 5 4 5 13 21 10 9 15 21 8 21 2 9 10 11 12 13 14 1 2

---

### **样例解释**

> 操作步骤中间结果（详见题目描述）。

---

### **代码限制**

> - **Java**：时间限制 1100 ms，内存限制 512 MB。
> - **其他语言**：时间限制 400 ms，内存限制 64 MB，栈限制 8192 KB。
> - **代码长度**：≤ 16 KB。

### **来源**

> 杭州百腾教育科技有限公司 · 作者：DAI, Longao

---

注：题目保证操作过程中序列长度不超过 \`100N\`。

### **AC code**

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
int find(const vector<int>&a,const vector<int>&b){
    vector<int>st;
    if(b.empty()) return -1;
    for(int i=1;i<a.size();i++){
        if(a[i]==b[1]) st.push_back(i);
    }
    for(int i=0;i<st.size();i++){
        int s=st[i];
        bool f(0);
        for(int j=s;j<s+b.size()-1;j++){
            if(a[j]!=b[j-s+1]) f=1;
        }
        if(!f) return s;
    }
    return -1;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,m;cin>>n>>m;
    vector<int>a(n+1);
    for(int i=1;i<=n;i++) cin>>a[i];
    for(int i=1,op;i<=m;i++){
        cin>>op;
        if(op==1){
            int n1,n2;
            cin>>n1;
            vector<int>a1(n1+1);
            for(int i=1;i<=n1;i++) cin>>a1[i];
            cin>>n2;
            vector<int>a2(n2+1);
            for(int i=1;i<=n2;i++) cin>>a2[i];
            int pos=find(a,a1);
            if(pos==-1) continue;
            vector<int>pre,suf;
            vector<int>resa;
            for(int i=1;i<pos;i++) pre.push_back(a[i]);
            for(int i=pos+a1.size()-1;i<a.size();i++) suf.push_back(a[i]);
            for(int i=0;i<pre.size();i++) resa.push_back(pre[i]);
            for(int i=1;i<=n2;i++) resa.push_back(a2[i]); 
            for(int i=0;i<suf.size();i++) resa.push_back(suf[i]);
            n=resa.size();
            resa.insert(resa.begin(),0);
            a=resa;
        }
        else if(op==2){
            for(int i=1;i<=n-1;i++){
                if((a[i]+a[i+1])%2==0){
                    int num=(a[i]+a[i+1])/2;
                    a.insert(a.begin()+i+1,num);
                    i++;
                    n++;
                }
            }
        }
        else if(op==3){
            int l,r;cin>>l>>r;
            if(l^r) reverse(a.begin()+l,a.begin()+r+1);
        }
    }
    for(int i=1;i<=n;i++) cout<<a[i]<<" \\n"[i==n];
    return 0;
}
/*
赛时为此浪费一小时debug QWQ
*/
\`\`\``,
  },
  {
    slug: "abc-xor-sigma-e",
    title: "E - Xor Sigma Problem",
    excerpt: "Time Limit: 2 sec / Memory Limit: 1024 MB Score : 450 points You are given an ",
    date: "2025-04-20",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `Time Limit: 2 sec / Memory Limit: 1024 MB

Score : 450 points

### Problem Statement

> You are given an integer sequence $A=(A_1,\\ldots,A_N)$ of length $N$. Find the value of the following expression:
>
> $\\displaystyle \\sum_{i=1}^{N-1}\\sum_{j=i+1}^N (A_i \\oplus A_{i+1}\\oplus \\ldots \\oplus A_j)$.
>
> Notes on bitwise XOR The bitwise XOR of non-negative integers $A$ and $B$, denoted as $A \\oplus B$, is defined as follows:
>
> - In the binary representation of $A \\oplus B$, the digit at the $2^k$ ($k \\geq 0$) position is $1$ if and only if exactly one of the digits at the $2^k$ position in the binary representations of $A$ and $B$ is $1$; otherwise, it is $0$.
>
> For example, $3 \\oplus 5 = 6$ (in binary: $011 \\oplus 101 = 110$).  
> In general, the bitwise XOR of $k$ integers $p_1, \\dots, p_k$ is defined as $(\\cdots ((p_1 \\oplus p_2) \\oplus p_3) \\oplus \\cdots \\oplus p_k)$. It can be proved that this is independent of the order of $p_1, \\dots, p_k$.

### Constraints

> - $2 \\leq N \\leq 2 \\times 10^5$
> - $1 \\leq A_i \\leq 10^8$
> - All input values are integers.

### Input

> The input is given from Standard Input in the following format:
>
> $N$  
> $A_1$ $A_2$ $\\ldots$ $A_{N}$

### Output

> Print the answer.

### Sample Input 1

> 3  
> 1 3 2

### Sample Output 1

> 3

$A_1 \\oplus A_2 = 2$, $A_1 \\oplus A_2 \\oplus A_3 = 0$, and $A_2 \\oplus A_3 = 1$, so the answer is $2 + 0 + 1 = 3$.

### Sample Input 2

> 7  
> 2 5 6 5 2 1 7

### Sample Output 2

> 83

### 解题思路

> 题意很简单，求解所有连续子串异或和的和减去整串数字之和即可  
> 连续子串异或和考虑拆位，遍历每一位数的数位，当前数位遍历到0时与之前所有出现的1进行异或，产生（1出现个数）*（1LL<<当前数位）的价值;  
> 顺序遍历即可，复杂度 O(nlg(n))

### AC code

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n;cin>>n;
    vector<ll>a(n+1);
    vector<ll>pre(n+1);
    vector<ll>f(31);
    ll ans=0;
    for(int i=1;i<=n;i++) cin>>a[i];
    for(int i=1;i<=n;i++) pre[i]=pre[i-1]^a[i];
    for(int i=1;i<=n;i++){
        for(int j=0;j<31;j++){
            if(pre[i]>>j&1) ans+=(1LL<<j)*(i-f[j]);
            else ans+=(1LL<<j)*f[j];
        }
        for(int j=0;j<31;j++){
            f[j]+=(pre[i]>>j&1);
        }
    }
    ll sum=accumulate(a.begin(),a.end(),0LL);
    cout<<ans-sum<<endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "abc359-d",
    title: "At359 D - Avoid K Palindrome",
    excerpt: "[原题链接](https://atcoder.jp/contests/abc359/tasks/abc359 d) You are given a stri",
    date: "2025-04-16",
    category: "atcoder",
    tags: ["AtCoder", "题解"],
    math: true,
    body: `## D.Avoid K Palindrome

[原题链接](https://atcoder.jp/contests/abc359/tasks/abc359_d)

#### Problem Statement

> You are given a string $S$ of length $N$ consisting of characters \`A\`, \`B\`, and \`?\`.
>
> You are also given a positive integer $K$. A string $T$ consisting of \`A\` and \`B\` is considered a **good string** if it satisfies the following condition:
>
> - **No** contiguous substring of length $K$ in $T$ is a palindrome.
>
> Let $q$ be the number of \`?\` characters in $S$. There are $2^q$ strings that can be obtained by replacing each \`?\` in $S$ with either \`A\` or \`B\`. Find how many of these strings are good strings.
>
> The count can be very large, so find it modulo $998244353$.

#### Constraints:

> - $2 \\leq K \\leq N \\leq 1000$
> - $K \\leq 10$
> - $S$ is a string consisting of \`A\`, \`B\`, and \`?\`.
> - The length of $S$ is $N$.
> - $N$ and $K$ are integers.

#### Sample Input:

> 7 4  
> AB?A?BA

#### Sample Output:

> 1

The given string has two \`?\`s. There are four strings obtained by replacing each \`?\` with \`A\` or \`B\`:

- \`ABAAABA\`
- \`ABAABBA\`
- \`ABBAABA\`
- \`ABBABBA\`

Among these, the last three contain the contiguous substring \`ABBA\` of length 4, which is a palindrome, and thus are not good strings.

Therefore, you should print \`1\`.

#### 解题思路：

> 观察发现数据范围十分小，可以通过暴力转移的代码 O(2$^{k}$·n)，考虑状态压缩，  
> 1对应\`A\`,0对应\`B\`，\`?\`的时候两种状态都进行枚举  
> 在枚举到的区间小于k的时候默认肯定不能构成长为k的回文子串，  
> 在枚举区间等于k的时候可以通过左边界和右边界同时右移保证区间长度是k，判断每一个长为k的区间。

***AC code1:***

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const int mod=998244353;
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,k;cin>>n>>k;
    string s;cin>>s;
    vector f(n+2,vector<ll>(2050));
    auto check=[&](int x)->bool{
        for(int i=0;i<k;i++){
            int low=(x>>i&1);
            int high=(x>>(k-1-i)&1);
            if(low!=high) return 1;
        }
        return 0;
    };
    if(s[0]!='B') f[0][1<<(k-2)]=1;
    if(s[0]!='A') f[0][0]=1;
    for(int i=1;i<n;i++){
        for(int x=0;x<(1<<k-1);x++){
            if(s[i]!='B'&&(i<k-1||check(x|(1<<k-1)))){
                (f[i][x>>1|1<<(k-2)]+=f[i-1][x])%=mod;
            }
            if(s[i]!='A'&&(i<k-1||check(x))){
                (f[i][x>>1]+=f[i-1][x])%=mod;
            }
        }
    }
    ll ans=0;
    for(int i=0;i<(1<<k-1);i++) (ans+=f[n-1][i])%=mod;
    cout<<ans<<endl;
    return 0;
}
\`\`\``,
  },
  {
    slug: "cf-1015",
    title: "Codeforces Round 1015, Div. 1 + Div. 2 C.You Soared Afar With Grace",
    excerpt: "[原题链接](https://codeforces.com/contest/2084/problem/C) 给你一个长度为 n 的排列组合 a 和 b 。您",
    date: "2025-04-06",
    category: "codeforces",
    tags: ["Codeforces", "题解"],
    math: true,
    body: `[原题链接](https://codeforces.com/contest/2084/problem/C)

#### Problem Statement

> 给你一个长度为 n 的排列组合 a 和 b 。您最多可以执行下面的操作 n 次：  
> 选择两个索引 i 和 j ( 1≤i,j≤n , i≠j )，将 ai 与 aj 交换，将 bi 与 bj 交换。  
> 判断 a 和 b 在运算后能否互为相反数。换句话说，对于每个 i=1,2,…,n , ai=bn+1−i .  
> 如果可能，输出任何有效的运算序列。否则，输出 −1 。

#### Constraints:

> 输入
>
> 每个测试包含多个测试用例。第一行包含测试用例的数量 t ( 1≤t≤104 )。测试用例说明如下。
>
> 每个测试用例的第一行都包含一个整数 n ( 2≤n≤2⋅105 ) - 排列的长度。
>
> 第二行包含 n 个整数 a$_{1}$,a$_{2}$,…,a$_{n}$ ( 1≤a$_{i}$≤n )。
>
> 第三行包含 n 个整数 b$_{1}$,b$_{2}$,…,b$_{n}$ ( 1≤b$_{i}$≤n )。  
> 可以保证 a 和 b 是长度为 n 的排列。  
> 保证所有测试用例中 n 的总和不超过 2⋅10$^{5}$ 。

#### Sample Input:

> 400

#### Sample Output:

> 24

#### 解题思路：

> 注意到，互为逆序的两个序列最后一定是中心对称的，因此，如果可以将某个a与b相同的位置与  
> 与中心位置互换，又因为每个序列与最终序列逆序对（看下标）个数最多不超过n个，每次交换消除一对，那么最多进行n/2次交换。  
> 最后用一个map维护a种每个数对应的下标，遍历b中元素，将位置pos[b$_{i}$]与n-i+1模拟交换即可

### AC code:

\`\`\`cpp
void solve(){
    int n;cin>>n;
    vector<int>a(n+1),b(n+1);
    map<int,int>mp,pos;
    for(int i=1;i<=n;i++) cin>>a[i],pos[a[i]]=i;
    for(int i=1;i<=n;i++) cin>>b[i];
    if(a==b) {cout<<-1<<endl;return;}
    for(int i=1;i<=n;i++){
        if(!mp.count(a[i])) mp[a[i]]=b[i],mp[b[i]]=a[i];
        else{
            if(mp[a[i]]!=b[i]) {cout<<-1<<endl;return;}
        }
    }
    vector<pair<int,int>>toswap;
    for(int i=1;i<=n;i++){
        if(mp[a[i]]==a[i]) {
            int x=i,y=(n+1)/2;
            if(x==y) continue;
            if(x>y) swap(x,y);
            swap(a[x],a[y]);
            swap(b[x],b[y]);
            pos[a[x]]=x;
            pos[a[y]]=y;
            toswap.push_back({x,y});
        }
    }
    for(int i=1;i<=n/2;i++){
        int x=n-i+1,y=pos[b[i]];
        if(x==y) continue;
        if(x>y) swap(x,y);
        swap(a[x],a[y]);
        swap(b[x],b[y]);
        pos[a[x]]=x;
        pos[a[y]]=y;
        toswap.push_back({x,y});
    }
    for(int i=1;i<=n;i++){
        if(a[i]!=b[n-i+1]) {cout<<-1<<endl;return;}
    }//check for right
    cout<<toswap.size()<<endl;
    for(auto &[x,y]:toswap){
        cout<<x<<' '<<y<<endl;
    }
}
\`\`\``,
  },
  {
    slug: "wzu-school-2025",
    title: "WZU_校赛补题",
    excerpt: "题面描述 温州大学第十八届“小橙教育杯”大学生程序设计竞赛的奖金是特等奖480元/队，一等奖240元/队，二等奖120元/队，三等奖60元/队，最佳女队奖1",
    date: "2025-04-05",
    category: "contest",
    tags: ["校赛", "题解"],
    math: true,
    body: `## A.奖金发放

***题面描述***

> 温州大学第十八届“小橙教育杯”大学生程序设计竞赛的奖金是特等奖480元/队，一等奖240元/队，二等奖120元/队，三等奖60元/队，最佳女队奖120元/队。按评奖规定，特等奖1队（可能空缺），一等奖10队或8%有效参赛队数（以少者为准，下同），二等奖20队或16%有效参赛队数，三等奖30队或24%有效参赛队数，最佳女队奖1队（可能空缺）。如果有效队数已知，获奖队数按***四舍五入***计算。问奖金发放总额最多是多少，最少又是多少？

***输入格式:***

> 先输入整数t，表示问题个数。然后输入t个整数，表示有效参赛队数。

***输出格式:***

> 对每个问题，在一行内输出奖金发放总额的最大值和最小值，用一个空格隔开。所有数据都不会超过int型变量的范围。

***输入样例:***

> 3  
> 107  
> 58  
> 148

***输出样例:***

> 6360 5760  
> 3720 3120  
> 7200 6600

***AC code:***

\`\`\`cpp
void solve(){
    int n;cin>>n;
    int num1=min((int)round((double)n*0.08),10);
    int num2=min((int)round((double)n*0.16),20);
    int num3=min((int)round((double)n*0.24),30);
    int ans=num1*240+num2*120+num3*60;
    cout<<ans+600<<' '<<ans<<endl;
}
\`\`\`

## B.Hole Enthusiast

***题面描述***

> A hole enthusiast ACMer has a peculiar habit: whenever he  
> sees a number, he can't help but count the number of "holes" in it. The digit 0 has one hole, 1, 2, 3, 4, 5, and 7 have no holes, 6 and 9 have one hole, and 8 has two holes. Therefore, the total number of holes in a number is the sum of the holes in each of its digits. For example, the number 68530 has a  
> total of 4 holes.

***Input:***

> The first line contains an integer T(1≤T≤10), representing the number of test cases. Each test case contains a non-negative  
> integer n(0≤n≤2×10$^{9}$ ), without leading zeros.

***Output:***

> For each test case, output a single line containing the total number of holes in the number.

***Sample Input:***

> 3  
> 68530  
> 4517  
> 108

***Sample Output:***

> 4  
> 0  
> 3

***AC code:***

\`\`\`cpp
map<char,int>mp={{'0',1},{'6',1},{'8',2},{'9',1}};
void solve(){
    string s;cin>>s;
    ll ans=0;
    for(int i=0;i<s.size();i++) ans+=mp[s[i]];
    cout<<ans<<endl;
}
\`\`\`

## C.江滨路对岸的风景(1)

***题面描述***

> 江滨路对岸绿水青山，风景优美。漫步也好、骑行也罢，抑或驱车，美不胜收的景色让人心旷神怡。可是城市规划与建设出了点问题，商家、机构、私人会所纷纷在江滨路的水岸一侧违章修建了各种建筑物，美其名曰“江景轩”“水岸生活”“岸芷汀兰”，挡住了江滨路上观光客眺望对岸的视线。
>
> 设想江滨路是直线上分布的一系列整数格点{1,2,⋯,n}，违章建筑是一个整数线段[a$_{i}$,b$_{i}$](1≤ a$_{i}$≤b$_{i}$≤n,i=1,⋯,m)，表示遮挡了江滨路上的一段连续的整数格点a$_{i}$,a$_{i+1}$,⋯,b$_{i}$  
> 。有q个观光客，每个观光客从江滨路的s$_{j}$​ 格点步行（骑行或驱车）到t j​ 格点(1≤s$_{j}$​≤t$_{j​}$≤n，j=1,⋯,q)，问每个观光客能看到多少对岸的风景，即路段[s$_{j}$​,t$_{j​}$]风景没被遮挡的格点数是多少。

***输入格式:***

> 先输入n,m和q，分别表示违章建筑数量和观光客人数。(1≤n,m,q≤1000)
>
> 然后输入2m个整数a$_{1}$,b$_{1}$,a$_{2}$,b$_{2}$,⋯,a$_{m}$,b$_{m}$，表示各个建筑物线段。(1≤a$_{i}$≤b$_{i}$≤n)然后输入2q个整数s$_{1}$,t$_{1}$,s$_{2}$,t$_{2}$,⋯,s$_{q}$,t$_{q}$，表示各个观光客的观光路段。(1≤s$_{j}$≤t$_{j}$≤n)

***输出格式:***

> 对于每个询问，输出一行整数，表示能看见的风景长度（没被遮挡的格点数）。

***输入样例:***

> 12 5 3  
> 1 5 4 6 9 9 1 2 8 10  
> 1 12 2 9 5 5

***输出样例:***

> 3  
> 1  
> 0

***AC code:***

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,m,q;    
    cin>>n>>m>>q;    
    vector<int>a(n+1);
    for(int i=1,x,y;i<=m;i++) {
        cin>>x>>y;
        for(int j=x;j<=y;j++) a[j]=1;
    }
    for(int i=1,x,y;i<=q;i++){
        ll ans=0;
        cin>>x>>y;
        for(int j=x;j<=y;j++) if(!a[j]) ans++;
        cout<<ans<<endl;
    }
    return 0;
}
\`\`\`

## D.栅格填数

***题面描述***

> 栅格填数在计算机图形显示中有很多应用。填数方式有两种，设要填的范围是一个N行M列的矩阵。一种填法是填完上一行再填下一行，每个从左往右填，依次填入从1开始的连续整数，一直到N×M。另一种填法是填完左列再填右列，每列从上往下，依次填入从1开始的连续整数。  
> 例如：当N=2,M=4，栅格的两种填数结果是  
> ![](assets/img/uploads/cnblogs/18810240-1.png)  
> 两种填法在同一位置数字相同的栅格已用黄色标出，共有2个。对任意的正整数N,M，数字相同的栅格有几个呢？

***输入格式:***

> 第一行输入问题整数T，表示问题的个数。接下来T行，每行输入两个整数N和M，表示矩阵的行数和列数。  
> (T≤1000, 1≤N,M≤2×10$^{9}$)

***输出格式:***

> 输出T行，为每个问题的答案，即两种填法数字相同的栅格数。

***输入样例:***

> 1  
> 2 4

***输出样例:***

> 2

***解题思路:***

> 注意到,a$_{ij}$=n*(i-1)+j,而b$_{ij}$=i+(j-1)*m,要找到两矩阵重复元素出现个数,就要求a$_{ij}$=b$_{ij}$的个数,尝试化简式子  
> n*(i-1)+j=i+(j-1)*m  
> i*(n-1)-n=j*(m-1)-m  
> i*(n-1)-n-1=j*(m-1)-m-1  
> (i-1)*(n-1)=(j-1)*(m-1)  
> 即求(i-1)/(j-1)=(m-1)/(n-1)满足这样条件的ij个数,求最大公约数就可以啦

***AC code:***

\`\`\`cpp
void solve(){
    int n,m;cin>>n>>m;
    cout<<__gcd(n-1,m-1)+1<<endl;
}
\`\`\`

## E.多多益善

***题面描述***

> 我也想编个好的故事给你们当题目，可是并没这能力。直接说我的意思吧。  
> 有很多好东西，让你拣，你最多只能拣走总重量W的东西，每样东西的重量和价值都是已知的。对单件东西，你也可以掰一部分来，掰来a%，价值也是它的a%。问你拣的总价值最多达到多少。

***输入格式:***

> 输入好东西的个数n，以及总重量W。再输入2n个正整数，w$_{1}$ ,v$_{1}$​,w$_{2}$,v$_{2}$ ,⋯,w$_{n}$,v$_{n}$ ，分别是每个东西的重量和价值。1≤n≤w≤10$^{5}$。0<v$_{i}$,w$_{i}$<=10$^{4}$ 。

***输出格式:***

> 对每个问题，在一行内输出奖金发放总额的最大值和最小值，用一个空格隔开。所有数据都不会超过int型变量的范围。

***输入样例:***

> 3 10  
> 10 14  
> 2 5  
> 4 1

***输出样例:***

> 16.200

***AC code:***

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const int N=2e5+10;
struct node{
    int a,b;
    double c;
    friend bool operator<(node a,node b){
        return a.c>b.c;
    }
}a[N];
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,w;cin>>n>>w;
    for(int i=1;i<=n;i++) cin>>a[i].a>>a[i].b,a[i].c=(double)a[i].b/a[i].a;
    sort(a+1,a+1+n);
    double ans=0;
    for(int i=1;i<=n&&w>0;){
        ans+=a[i].c;
        a[i].a--;
        w--;
        if(!a[i].a) i++;
    }
    cout<<fixed<<setprecision(3)<<ans<<endl;
    return 0;
}
\`\`\`

## F.整数K分解

***题面描述***

> 给定两个正整数N,K，问能否把N表示成恰好K个3$^{m}$形式（m是非负整数）的整数之和？

***输入格式:***

> 第一行输入问题个数T。接下来T行，每行输入两个整数N和K。(0<N,K≤10$^{9}$)

***输出格式:***

> 输出T行，对于每个问题，如果可以输出 Yes，否则输出No。

***输入样例:***

> 2  
> 5 3  
> 4 3

***输出样例:***

> Yes  
> No

***解题思路:***

> 注意到,K最大取值是n,最小取值是K的三进制中1的个数,三进制满足每三位可以进一位,那么  
> 有K的取值可以为n,n-2,n-4,n-6...x(x是k的三进制中1的个数),  
> 因此只需判断n与k的奇偶性并判断k是否在最小与最大区间中

***AC code:***

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
ll q_pow(int x){
    ll s=1;
    while(x){
        if(x&1){
            s=(s<<1)+s;
        }
        x>>=1;
    }
    return s;
}//3次幂计算
void solve(){
    ll n,k;cin>>n>>k;
    int Min=0,Max=n;
    int i=0;
    auto pren(n);
    while(n){
        i=0;
        while(q_pow(i)<=n) i++;
        i--;
        n-=q_pow(i);
        Min++;
    }
    cout<<((k>=Min&&k<=Max&&(pren-k)%2==0)?"Yes":"No")<<endl;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int T;cin>>T;
    while(T--) solve();
    return 0;
}
\`\`\`

## J.丁税第五版

***题面描述***

> 作为一国之大司徒，制定一套丁税（面向个人的税收）方案责无旁贷。大司徒在推出前四版方案之后，仍觉不甚完美。他发现数据的“连续度”既可操作又极具识别性，决定以此确定税基。户部提供的数据是一个大小为n的正整数序列a$_{1}$, a$_{2}$,⋯,a$_{n}$​ ，而每个臣民具有两个表示身份的数s,t(1≤s,t≤n)，他的税基就是子段a s ,⋯,a t 的连续度，即子段元素上下限之间没有出现的整数个数除以该子段的元素跨度。例如子段是(8, 2, 5, 2, 3)，最小元是2，最大元是8，2~8跨度为7，其中没有出现的数字是4,6,7，共3个，所以税基为3/7。特别地，如果s=t，税基是0，表示特权臣民。  
> 但是问题又来了，大批臣民只知道自己的s,t，于是纷纷来询问自己的税基。大司徒面对一大批臣民的询问，需要逐一回答。

***输入格式:***

> 先输入n,m，分别表示序列a的长度和询问次数。然后输入n个整数，表示序列元素a$_{i}$ 。最后输入2m个整数s$_{i}$,t$_{i}$ (1≤s$_{i}$≤t $_{i}$≤n)，表示臣民的身份数字。(1≤n,m≤50000,1≤a$_{i}$≤50000)

***输出格式:***

> 对每次询问，输出臣民关心的税基，用最简分数格式（如3/7），独占一行。

***输入样例:***

> 10 4  
> 5 3 5 5 4 2 2  
> 4 8 2  
> 1 8  
> 7 10  
> 2 5  
> 1 3

***输出样例:***

> 0/1  
> 4/7  
> 0/1  
> 1/3

***解题思路:***

> 本题是离线询问区间最值和在区间中元素种类的变式，离线询问区间最值直接st表就行了，喜欢莫队和树状数组的小朋友一眼就能看出来做法。  
> ps:如果强制在线可能会很麻烦，偶没学过。

***AC code1(莫队):***

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const int N=2e5+10;
int a[20][N],b[20][N];
ll ans;
int cnt[N];
struct Q{
    int l,r,id,pos;
    friend bool operator<(Q a,Q b){
        return (a.pos==b.pos)?((a.pos&1)?(a.r<b.r):(a.r>b.r)):(a.l<b.l);
    }
}q[N];
int querymin(const int &l,const int &r){
    int len=__lg(r-l+1);
    return min(b[len][l],b[len][r-(1<<len)+1]);
}
int querymax(const int &l,const int &r){
    int len=__lg(r-l+1);
    return max(a[len][l],a[len][r-(1<<len)+1]);
}
void add(int x){
    int y=a[0][x];
    if(cnt[y]==0) ans++;
    cnt[y]++;
}
void sub(int x){
    int y=a[0][x];
    cnt[y]--;
    if(cnt[y]==0) ans--;
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    int n,m;cin>>n>>m;
    int siz=sqrt(n+0.5);
    for(int i=1;i<=n;i++) cin>>a[0][i],b[0][i]=a[0][i];
    int len=__lg(n);
    for(int i=1;i<=len;i++){
        for(int j=1;j<=n-(1<<i)+1;j++){
            a[i][j]=max(a[i-1][j],a[i-1][j+(1<<i-1)]);
            b[i][j]=min(b[i-1][j],b[i-1][j+(1<<i-1)]);
        }
    }
    vector<pair<int,int>>res(m+1);
    for(int i=1,l,r;i<=m;i++){
        cin>>q[i].l>>q[i].r;
        q[i].id=i;
        q[i].pos=(q[i].l-1)/siz;
        res[i].second=querymax(q[i].l,q[i].r)-querymin(q[i].l,q[i].r)+1;
    }
    sort(q+1,q+1+m);
    int l=1,r=0;//经典左闭右闭写法
    for(int i=1;i<=m;i++){
        while(l>q[i].l) add(--l);
        while(r<q[i].r) add(++r);
        while(l<q[i].l) sub(l++);
        while(r>q[i].r) sub(r--);
        res[q[i].id].first=res[q[i].id].second-ans;
    }
    for(int i=1;i<=m;i++){
        if(res[i].first==0||res[i].second==0) res[i]={0,1};
        else {
            int base=__gcd(res[i].first,res[i].second);
            res[i].first/=base,res[i].second/=base;
        }
        cout<<res[i].first<<'/'<<res[i].second<<endl;
    }
    return 0;
}
//离线莫队维护区间可重性
\`\`\`

***AC code2(树状数组):***

\`\`\`cpp
#include<bits/stdc++.h>
using namespace std;
#define endl '\\n'
typedef long long ll;
const int N=2e5+10;
struct Q{
    int l,idx;
};
int n,m;
int a[20][N],b[20][N],tree[N*2];
inline int lowbits(const int &x){ return x&-x; }
void add(int x,const int &k){
    while(x<=n){
        tree[x]+=k;
        x+=lowbits(x);
    }
}
int sum(int x){
    int ans=0;
    while(x){
        ans+=tree[x];
        x&=x-1;
    }
    return ans;
}
void init(){
    int len=__lg(n);
    for(int i=1;i<=len;i++){
        for(int j=1;j<=n-(1<<i)+1;j++){
            a[i][j]=max(a[i-1][j],a[i-1][j+(1<<i-1)]);
            b[i][j]=min(b[i-1][j],b[i-1][j+(1<<i-1)]);
        }
    }
}
int q_min(const int &l,const int &r){
    int len=__lg(r-l+1);
    return min(b[len][l],b[len][r-(1<<len)+1]);
}
int q_max(const int &l,const int &r){
    int len=__lg(r-l+1);
    return max(a[len][l],a[len][r-(1<<len)+1]);
}
int main(){
    cin.tie(0)->ios::sync_with_stdio(false);
    cin>>n>>m;
    for(int i=1;i<=n;i++) cin>>a[0][i],b[0][i]=a[0][i];
    init();
    vector<vector<Q>>query(n+1);
    for(int i=0,l,r;i<m;i++){
        cin>>l>>r;
        query[r].push_back(Q{l,i});
    }
    map<int,int>las;//每个元素最后出现的位置
    vector<pair<int,int>>res(m);
    for(int r=1;r<=n;r++){
        if(las.count(a[0][r])){
            add(las[a[0][r]],-1);
        }
        add(r,1);
        las[a[0][r]]=r;
        for(auto &q:query[r]){
            auto [l,idx]=q;
            int fenmu=q_max(l,r)-q_min(l,r)+1;
            int fenzi=fenmu-(sum(r)-sum(l-1));

            int base=__gcd(fenzi,fenmu);
            if(base==0) base=1,fenmu=1;
            fenzi/=base,fenmu/=base;
            res[idx]={fenzi,fenmu};
        }
    }
    for(auto &[x,y]:res){
        cout<<x<<'/'<<y<<endl;
    }
    return 0;
}
\`\`\``,
  },
];
