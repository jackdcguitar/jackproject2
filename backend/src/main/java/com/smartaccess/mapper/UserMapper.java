package com.smartaccess.mapper;

import com.smartaccess.model.mysql.User;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

import java.util.List;

/**
 * MyBatis Mapper - users 表
 */
@Mapper
public interface UserMapper {

    /**
     * 根據 ID 查詢用戶
     */
    User selectById(@Param("id") Long id);

    /**
     * 根據用戶名查詢用戶（含角色與權限）
     */
    User selectByUsername(@Param("username") String username);

    /**
     * 根據 Email 查詢用戶
     */
    User selectByEmail(@Param("email") String email);

    /**
     * 批次查詢用戶
     */
    List<User> selectByIds(@Param("ids") List<Long> ids);

    /**
     * 查詢所有用戶（分頁）
     */
    List<User> selectAll(@Param("offset") int offset, @Param("limit") int limit);

    /**
     * 計算總數
     */
    long countAll();

    /**
     * 插入用戶
     */
    int insert(User user);

    /**
     * 更新用戶
     */
    int updateById(User user);

    /**
     * 刪除用戶（軟刪除，設為 disabled）
     */
    int deleteById(@Param("id") Long id);

    /**
     * 鎖定用戶
     */
    int lockUser(@Param("id") Long id);

    /**
     * 解鎖用戶
     */
    int unlockUser(@Param("id") Long id);

    /**
     * 更新密碼
     */
    int updatePassword(@Param("id") Long id, @Param("passwordHash") String passwordHash);
}
