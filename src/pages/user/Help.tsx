import React, { useState } from 'react';
import { Link } from 'react-router-dom';

type Tab = 'tutorial' | 'contact';

const steps = [
  { icon: 'person_add', title: '注册账号', desc: '使用学号/教工号注册账号，设置密码和安全问题，完成后即可登录。' },
  { icon: 'search', title: '浏览信息', desc: '在首页浏览所有失物招领信息，可按分类、地点筛选，也可搜索关键词快速查找。' },
  { icon: 'edit_note', title: '发布信息', desc: '点击"发布信息"按钮，选择"丢失"或"捡到"，填写物品名称、分类、地点、时间等详细信息并提交。' },
  { icon: 'hourglass_top', title: '等待审核', desc: '提交后信息进入审核状态，管理员审核通过后会在首页展示，请耐心等待。' },
  { icon: 'smart_toy', title: '智能匹配', desc: '系统会自动根据物品特征进行匹配推荐，在物品详情页可查看匹配度高的相关物品。' },
  { icon: 'chat', title: '联系失主/拾主', desc: '找到匹配物品后，可通过详情页的联系方式或留言功能与对方取得联系。' },
  { icon: 'bookmark', title: '收藏关注', desc: '对感兴趣的物品可以点击收藏，方便后续在"我的收藏"中快速查看。' },
  { icon: 'check_circle', title: '完成认领', desc: '确认物品归还后，可在"我的发布"中编辑物品状态，管理员会将信息归档。' },
];

const admins = [
  { name: '系统管理员', role: '平台运维', email: 'admin@campus.edu.cn', phone: '0571-88888888', time: '工作日 8:30-17:30' },
  { name: '失物招领办公室', role: '线下服务', email: 'lostandfound@campus.edu.cn', phone: '0571-66666666', time: '周一至周五 9:00-17:00', address: '学生服务中心 102 室' },
];

export default function Help() {
  const [tab, setTab] = useState<Tab>('tutorial');

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center gap-2 mb-6">
        <Link to="/user/home" className="flex items-center gap-1 text-sm text-slate-500 hover:text-primary">
          <span className="material-symbols-outlined text-lg">arrow_back</span>返回首页
        </Link>
      </div>
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold">帮助中心</h1>
        <p className="text-sm text-slate-500 mt-2">了解如何使用失物招领平台，或联系管理员获取帮助</p>
      </div>

      {/* Tab Buttons */}
      <div className="flex justify-center gap-3 mb-8">
        {([['tutorial', 'menu_book', '使用教程'], ['contact', 'support_agent', '联系管理员']] as const).map(([key, icon, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={'flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium transition-colors ' + (tab === key ? 'bg-primary text-white shadow-md' : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 hover:border-primary/50')}>
            <span className="material-symbols-outlined text-lg">{icon}</span>{label}
          </button>
        ))}
      </div>

      {/* Tutorial Tab */}
      {tab === 'tutorial' && (
        <div className="space-y-4">
          {steps.map((step, i) => (
            <div key={i} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 flex items-start gap-4">
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 text-primary shrink-0">
                <span className="material-symbols-outlined">{step.icon}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">步骤 {i + 1}</span>
                  <h3 className="font-bold text-sm">{step.title}</h3>
                </div>
                <p className="text-sm text-slate-500 leading-relaxed">{step.desc}</p>
              </div>
            </div>
          ))}
          <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-5 flex items-start gap-3">
            <span className="material-symbols-outlined text-blue-500 mt-0.5">info</span>
            <div>
              <h4 className="font-bold text-sm text-blue-700 dark:text-blue-300 mb-1">温馨提示</h4>
              <p className="text-sm text-blue-600 dark:text-blue-400 leading-relaxed">发布信息时请尽量提供详细的物品描述和准确的丢失/捡到地点，这将大大提高匹配成功率。如遇到问题，可切换到"联系管理员"获取帮助。</p>
            </div>
          </div>
        </div>
      )}

      {/* Contact Tab */}
      {tab === 'contact' && (
        <div className="space-y-6">
          {admins.map((admin, i) => (
            <div key={i} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-2xl">admin_panel_settings</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg">{admin.name}</h3>
                  <p className="text-sm text-slate-500">{admin.role}</p>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="material-symbols-outlined text-slate-400">email</span>
                  <div><p className="text-xs text-slate-400">邮箱</p><p className="text-sm font-medium">{admin.email}</p></div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="material-symbols-outlined text-slate-400">call</span>
                  <div><p className="text-xs text-slate-400">电话</p><p className="text-sm font-medium">{admin.phone}</p></div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                  <span className="material-symbols-outlined text-slate-400">schedule</span>
                  <div><p className="text-xs text-slate-400">服务时间</p><p className="text-sm font-medium">{admin.time}</p></div>
                </div>
                {admin.address && (
                  <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-lg">
                    <span className="material-symbols-outlined text-slate-400">location_on</span>
                    <div><p className="text-xs text-slate-400">地址</p><p className="text-sm font-medium">{admin.address}</p></div>
                  </div>
                )}
              </div>
            </div>
          ))}
          <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-5 flex items-start gap-3">
            <span className="material-symbols-outlined text-amber-500 mt-0.5">warning</span>
            <div>
              <h4 className="font-bold text-sm text-amber-700 dark:text-amber-300 mb-1">注意事项</h4>
              <p className="text-sm text-amber-600 dark:text-amber-400 leading-relaxed">请在服务时间内联系管理员。紧急情况可拨打电话，一般问题建议发送邮件，我们会在1个工作日内回复。</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
