/**
 * 人員管理功能
 *
 * 技術：原生 JavaScript + Fetch API
 * 用途：人員的新增、編輯、刪除、查詢
 */

/**
 * 載入人員資料
 */
async function loadPersonnelData() {
    try {
        const tbody = document.querySelector('#personnelTable tbody');
        showLoading(tbody);

        const response = await PersonnelAPI.getAll({ limit: 100 });
        const personnel = response.data.personnel;

        if (personnel.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">暫無人員資料</td></tr>';
            return;
        }

        tbody.innerHTML = personnel.map(person => `
            <tr>
                <td>${person.card_number}</td>
                <td>${person.full_name}</td>
                <td>${person.department || '-'}</td>
                <td>${person.position || '-'}</td>
                <td>
                    <span class="status-badge ${person.is_active ? 'status-active' : 'status-inactive'}">
                        ${person.is_active ? '啟用' : '停用'}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-primary" onclick="editPersonnel(${person.id})">編輯</button>
                    <button class="btn btn-sm btn-danger" onclick="deletePersonnel(${person.id}, '${person.full_name}')">刪除</button>
                </td>
            </tr>
        `).join('');

    } catch (error) {
        console.error('載入人員資料失敗:', error);
        showError('載入人員資料失敗');
    }
}

/**
 * 搜尋人員
 */
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('personnelSearch');
    if (searchInput) {
        searchInput.addEventListener('input', async (e) => {
            const search = e.target.value;
            if (AppState.currentPage === 'personnel') {
                try {
                    const tbody = document.querySelector('#personnelTable tbody');
                    const response = await PersonnelAPI.getAll({ search, limit: 100 });
                    const personnel = response.data.personnel;

                    if (personnel.length === 0) {
                        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;">找不到符合的人員</td></tr>';
                        return;
                    }

                    tbody.innerHTML = personnel.map(person => `
                        <tr>
                            <td>${person.card_number}</td>
                            <td>${person.full_name}</td>
                            <td>${person.department || '-'}</td>
                            <td>${person.position || '-'}</td>
                            <td>
                                <span class="status-badge ${person.is_active ? 'status-active' : 'status-inactive'}">
                                    ${person.is_active ? '啟用' : '停用'}
                                </span>
                            </td>
                            <td>
                                <button class="btn btn-sm btn-primary" onclick="editPersonnel(${person.id})">編輯</button>
                                <button class="btn btn-sm btn-danger" onclick="deletePersonnel(${person.id}, '${person.full_name}')">刪除</button>
                            </td>
                        </tr>
                    `).join('');
                } catch (error) {
                    console.error('搜尋人員失敗:', error);
                }
            }
        });
    }

    // 新增人員按鈕
    const addBtn = document.getElementById('addPersonnelBtn');
    if (addBtn) {
        addBtn.addEventListener('click', () => {
            showSuccess('新增人員功能開發中...');
        });
    }
});

/**
 * 編輯人員
 * @param {number} id - 人員 ID
 */
function editPersonnel(id) {
    showSuccess(`編輯人員 ID: ${id} 功能開發中...`);
}

/**
 * 刪除人員
 * @param {number} id - 人員 ID
 * @param {string} name - 人員姓名
 */
async function deletePersonnel(id, name) {
    if (!confirm(`確定要刪除人員「${name}」嗎？`)) {
        return;
    }

    try {
        await PersonnelAPI.delete(id);
        showSuccess('人員已刪除');
        loadPersonnelData();
    } catch (error) {
        showError('刪除人員失敗：' + error.message);
    }
}
