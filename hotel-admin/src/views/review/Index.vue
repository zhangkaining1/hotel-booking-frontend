<template>
  <div class="review-manage-page">
    <div class="page-header">
      <h2 class="page-title">评价管理</h2>
    </div>

    <div class="table-card">
      <el-form :inline="true" class="filter-form">
        <el-form-item label="酒店ID">
          <el-input v-model="filter.hotelId" placeholder="按酒店ID筛选" clearable />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="filter.status" placeholder="全部状态" clearable style="width: 120px">
            <el-option label="隐藏" :value="0" />
            <el-option label="正常" :value="1" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="fetchData">查询</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="tableData" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="userId" label="用户ID" width="100" />
        <el-table-column prop="hotelId" label="酒店ID" width="100" />
        <el-table-column prop="overallScore" label="综合评分" width="100">
          <template #default="scope">
            <el-rate v-model="scope.row.overallScore" disabled text-color="#ff9900" />
          </template>
        </el-table-column>
        <el-table-column prop="content" label="评价内容" min-width="200" show-overflow-tooltip />
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.status === 1 ? 'success' : 'danger'">
              {{ scope.row.status === 1 ? '正常' : '已隐藏' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="createTime" label="评价时间" width="160" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="scope">
            <el-button link type="primary" size="small" @click="openReplyDialog(scope.row)">回复</el-button>
            <el-button link :type="scope.row.status === 1 ? 'danger' : 'success'" size="small" @click="toggleStatus(scope.row)">
              {{ scope.row.status === 1 ? '隐藏' : '恢复' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-container" v-if="total > 0" style="margin-top: 20px; text-align: right;">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="total"
          layout="total, prev, pager, next"
          @current-change="fetchData"
        />
      </div>
    </div>

    <el-dialog title="评价详情与回复" v-model="dialogVisible" width="600px">
      <div v-if="currentReview">
        <p><strong>综合评分：</strong><el-rate v-model="currentReview.overallScore" disabled /></p>
        <p><strong>内容：</strong>{{ currentReview.content }}</p>
      </div>
      <el-input type="textarea" v-model="replyContent" placeholder="在此输入酒店回复..." rows="4" style="margin-top:20px" />
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitReply" :loading="replySubmitting">发送回复</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import request from '@/api/request'
import { ElMessage, ElMessageBox } from 'element-plus'

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)

const filter = ref({
  hotelId: '',
  status: ''
})

const dialogVisible = ref(false)
const currentReview = ref(null)
const replyContent = ref('')
const replySubmitting = ref(false)

const fetchData = async () => {
  loading.value = true
  try {
    const res = await request.get('/admin/reviews', {
      params: {
        pageNum: currentPage.value,
        pageSize: pageSize.value,
        hotelId: filter.value.hotelId || undefined,
        status: filter.value.status !== '' ? filter.value.status : undefined
      }
    })
    tableData.value = res.data?.list || []
    total.value = res.data?.total || 0
  } catch (err) {
    console.error('获取评价失败', err)
  } finally {
    loading.value = false
  }
}

const toggleStatus = (row) => {
  const newStatus = row.status === 1 ? 0 : 1
  const actionText = row.status === 1 ? '隐藏' : '恢复'
  ElMessageBox.confirm(`确认${actionText}该评价吗？`, '提示', { type: 'warning' })
    .then(async () => {
      try {
        await request.put(`/admin/reviews/${row.id}/status`, null, { params: { status: newStatus } })
        ElMessage.success('操作成功')
        fetchData()
      } catch (err) {
        console.error(err)
      }
    })
    .catch(() => {})
}

const openReplyDialog = (row) => {
  currentReview.value = row
  replyContent.value = ''
  dialogVisible.value = true
}

const submitReply = async () => {
  if (!replyContent.value.trim()) {
    return ElMessage.warning('请输入回复内容')
  }
  replySubmitting.value = true
  try {
    await request.post(`/admin/reviews/${currentReview.value.id}/reply`, null, {
      params: { reply: replyContent.value.trim() }
    })
    ElMessage.success('回复成功')
    dialogVisible.value = false
    fetchData()
  } catch (err) {
    console.error('回复评价失败', err)
  } finally {
    replySubmitting.value = false
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.page-title { margin-bottom: 0; }
.table-card { background: var(--color-bg-card); padding: 20px; border-radius: 8px; box-shadow: 0 2px 12px rgba(0, 0, 0, 0.05); }
.filter-form { margin-bottom: 15px; }
</style>
