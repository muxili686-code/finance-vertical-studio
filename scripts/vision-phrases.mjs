// Visible subjects, separate from the closed English queries sent to providers.
// Short, concrete descriptions also serve as competing labels for weak matches.
export const visualPhrases={
 warehouse:'仓库里堆放货物的货架',sorting:'快递包裹在传送带上分拣',packing:'把商品装进纸箱打包',courier:'快递员上门送货',
 ship:'海上航行的集装箱货轮',port:'集装箱码头',containers:'堆放着很多货运集装箱',rail:'铁路货运列车',
 truck:'公路上的大货车',assembly:'工厂车间的生产流水线',factory:'工业厂房建筑',car:'汽车制造工厂的装配线',
 electric:'电动汽车充电桩',cashier:'顾客在商店里结账',shelf:'超市里摆满商品的货架',shop:'服装店的橱窗',
 bag:'皮质手提包',office:'城市里的办公大楼',street:'繁华的商业步行街',contract:'人们在签署合同',
 cafe:'咖啡馆的吧台',beans:'咖啡豆特写',roast:'烘焙机里翻滚的咖啡豆',espresso:'咖啡机制作浓缩咖啡',
 brew:'手冲咖啡',cup:'一杯咖啡',restaurant:'餐馆后厨的厨师做菜',fields:'一片麦田',property:'住宅小区楼房',
 works:'建筑施工现场',steel:'炼钢厂车间',copper:'露天矿场',gold:'一堆黄金金条',crude:'油田抽油机',
 gas:'石油炼油厂',fuel:'加油站',solar:'太阳能光伏板',wind:'风力发电机群',grid:'高压输电线铁塔',
 banks:'银行营业厅柜台',notes:'一摞现金钞票',card:'信用卡刷卡消费',trading:'证券交易行情显示屏',
 chip:'一块电子芯片',wafer:'硅晶圆',board:'印刷电路板',server:'数据中心服务器机柜',cooling:'电脑散热器',
 fibre:'光纤线缆',robot:'工厂里的工业机器人机械臂',keyboard:'双手敲打电脑键盘',handset:'用手操作智能手机屏幕',
 battery:'锂电池组',freight:'货运飞机装货',handshake:'人们正在握手',receipt:'收银小票',accounts:'用计算器核对账目',
 charts:'桌上印在纸上的统计图表',meeting:'人们坐在会议室开会',shopper:'顾客在商店里挑选服饰',atm:'银行自动取款机',
 loading:'叉车搬运货物',driving:'高速公路上行驶的货车',air:'机场的客机',railway:'高速铁路列车',
 powerplant:'火力发电厂',lng:'天然气储罐与管道',grain:'储存粮食的筒仓',cotton:'田地里的棉花',
 foundry:'半导体工厂的无尘车间',laptop:'笔记本电脑',storefront:'沿街商店门面'
}
export const controls=['模糊的画面','白底文字','新闻报道截图','网站页面截图','人物对镜说话','电影字幕','办公室里的人','城市街景','一份文件','桌面上的物品','无人的自然风景','演示文稿','手部特写','商品展示','卡通插画','手机应用界面','商店收银员','人物采访画面']
export const neighbours=[
 ['port','containers','ship'],['server','fibre'],['assembly','factory','car','robot'],['ship','freight','loading'],
 ['chip','board','wafer','foundry'],['truck','driving'],['keyboard','laptop'],['shopper','shop','storefront'],
 ['cashier','receipt','card'],['espresso','brew','cup','cafe','beans','roast'],['shelf','shopper'],['banks','atm'],
 ['warehouse','sorting','packing','loading'],['gas','lng'],['accounts','charts']
]
