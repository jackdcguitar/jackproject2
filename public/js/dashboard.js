/**
 * 儀表板功能
 *
 * 技術：原生 JavaScript + Fetch API
 * 用途：顯示系統統計資訊和熱門門禁點
 */

/**
 * 載入儀表板資料
 */
async function loadDashboardData() {
    try {
        // 載入統計資訊
        const statsResponse = await AccessAPI.getStatistics();
        const stats = statsResponse.data;

        // 更新今日統計
        updateTodayStats(stats.today);

        // 載入人員總數
        const personnelResponse = await PersonnelAPI.getAll({ limit: 1 });
        document.getElementById('totalPersonnel').textContent =
            personnelResponse.data.pagination.total;

        // 載入門禁點總數
        const accessPointsResponse = await AccessPointAPI.getAll();
        document.getElementById('totalAccessPoints').textContent =
            accessPointsResponse.data.length;

        // 更新熱門門禁點
        updateTopAccessPoints(stats.topAccessPoints);

    } catch (error) {
        console.error('載入儀表板資料失敗:', error);
        showError('載入儀表板資料失敗');
    }
}

/**
 * 更新今日統計
 * @param {Array} todayStats - 今日統計資料
 */
function updateTodayStats(todayStats) {
    let granted = 0;
    let denied = 0;

    todayStats.forEach(stat => {
        if (stat.access_result === 'granted') {
            granted = stat.count;
        } else if (stat.access_result === 'denied') {
            denied = stat.count;
        }
    });

    document.getElementById('todayGranted').textContent = granted;
    document.getElementById('todayDenied').textContent = denied;
}

/**
 * 更新熱門門禁點表格
 * @param {Array} accessPoints - 門禁點資料
 */
function updateTopAccessPoints(accessPoints) {
    const tbody = document.querySelector('#topAccessPointsTable tbody');

    if (!accessPoints || accessPoints.length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">暫無資料</td></tr>';
        return;
    }

    tbody.innerHTML = accessPoints.map(ap => `
        <tr>
            <td>${ap.name}</td>
            <td>${ap.location || '-'}</td>
            <td>${ap.access_count}</td>
        </tr>
    `).join('');
}
