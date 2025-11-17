/**
 * 門禁點管理功能
 *
 * 技術：原生 JavaScript + Fetch API
 * 用途：門禁點的新增、編輯、刪除、查詢
 */

/**
 * 載入門禁點資料
 */
async function loadAccessPointsData() {
    try {
        const tbody = document.querySelector('#accessPointsTable tbody');
        showLoading(tbody);

        const response = await AccessPointAPI.getAll();
        const accessPoints = response.data;

        if (accessPoints.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;">暫無門禁點資料</td></tr>';
            return;
        }

        tbody.innerHTML = accessPoints.map(ap => `
            <tr>
                <td>${ap.name}</td>
                <td>${ap.location || '-'}</td>
                <td>${ap.device_id || '-'}</td>
                <td>
                    <span class="status-badge ${ap.is_active ? 'status-active' : 'status-inactive'}">
                        ${ap.is_active ? '啟用' : '停用'}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="editAccessPoint(${ap.id})">編輯</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteAccessPoint(${ap.id}, '${ap.name}')">刪除</button>
                </td>
            </tr>
        `).join('');

    } catch (error) {
        console.error('載入門禁點資料失敗:', error);
        showError('載入門禁點資料失敗');
    }
}

/**
 * 編輯門禁點
 * @param {number} id - 門禁點 ID
 */
function editAccessPoint(id) {
    showSuccess(`編輯門禁點 ID: ${id} 功能開發中...`);
}

/**
 * 刪除門禁點
 * @param {number} id - 門禁點 ID
 * @param {string} name - 門禁點名稱
 */
async function deleteAccessPoint(id, name) {
    if (!confirm(`確定要刪除門禁點「${name}」嗎？`)) {
        return;
    }

    try {
        await AccessPointAPI.delete(id);
        showSuccess('門禁點已刪除');
        loadAccessPointsData();
    } catch (error) {
        showError('刪除門禁點失敗：' + error.message);
    }
}

// 綁定新增門禁點按鈕
document.addEventListener('DOMContentLoaded', () => {
    const addBtn = document.getElementById('addAccessPointBtn');
    if (addBtn) {
        addBtn.addEventListener('click', () => {
            showSuccess('新增門禁點功能開發中...');
        });
    }
});
