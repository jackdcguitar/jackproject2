/**
 * 訪問記錄功能
 *
 * 技術：原生 JavaScript + Fetch API
 * 用途：查詢和篩選訪問記錄
 */

/**
 * 載入訪問記錄
 */
async function loadLogsData(params = {}) {
    try {
        const tbody = document.querySelector('#logsTable tbody');
        showLoading(tbody);

        const response = await AccessAPI.getLogs({ limit: 100, ...params });
        const logs = response.data.logs;

        if (logs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">暫無訪問記錄</td></tr>';
            return;
        }

        tbody.innerHTML = logs.map(log => `
            <tr>
                <td>${formatDateTime(log.access_time)}</td>
                <td>${log.personnel_name || '未知'}</td>
                <td>${log.card_number}</td>
                <td>${log.access_point_name} (${log.location || '-'})</td>
                <td>
                    <span class="status-badge ${log.access_result === 'granted' ? 'status-granted' : 'status-denied'}">
                        ${log.access_result === 'granted' ? '✅ 通行' : '❌ 拒絕'}
                    </span>
                </td>
                <td>${log.reason || '-'}</td>
            </tr>
        `).join('');

    } catch (error) {
        console.error('載入訪問記錄失敗:', error);
        showError('載入訪問記錄失敗');
    }
}

// 綁定篩選按鈕
document.addEventListener('DOMContentLoaded', () => {
    const filterBtn = document.getElementById('filterLogsBtn');
    if (filterBtn) {
        filterBtn.addEventListener('click', () => {
            const startDate = document.getElementById('logStartDate').value;
            const endDate = document.getElementById('logEndDate').value;
            const result = document.getElementById('logResult').value;

            const params = {};
            if (startDate) params.start_date = startDate;
            if (endDate) params.end_date = endDate;
            if (result) params.result = result;

            loadLogsData(params);
        });
    }
});
