// Business Intelligence Dashboard JavaScript Logic
const initDashboard = () => {
  // Ensure data exists
  if (!window.DashboardData) {
    console.error("DashboardData not found. Make sure src/data.js is loaded.");
    return;
  }
  
  const data = window.DashboardData;
  
  // State variables
  let currentTab = 'tab-overview';
  let mapInstance = null;
  let mapMarkers = [];
  let activeCharts = {};
  
  // Elements
  const sidebarLinks = document.querySelectorAll('.sidebar-menu-link');
  const sidebarMenuItems = document.querySelectorAll('.sidebar-menu-item');
  const views = document.querySelectorAll('.dashboard-view');
  const headerTitle = document.getElementById('header-title-text');
  const headerSubtitle = document.getElementById('header-subtitle-text');
  const sidebarToggle = document.getElementById('sidebar-toggle-btn');
  const sidebar = document.querySelector('.sidebar');
  
  // Format numbers to Indonesian locale
  const formatNum = (num) => {
    if (num === null || num === undefined) return '-';
    return new Intl.NumberFormat('id-ID').format(num);
  };
  
  // Format percentage
  const formatPct = (val) => {
    if (val === null || val === undefined) return '-';
    return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(val) + '%';
  };
  
  // Format rate with 4 decimal places
  const formatRate = (val) => {
    if (val === null || val === undefined) return '-';
    return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 }).format(val) + '%';
  };

  // 1. Navigation / Tab Switching
  const switchTab = (tabId) => {
    currentTab = tabId;
    
    // Update active class in sidebar
    sidebarMenuItems.forEach(item => {
      if (item.dataset.tab === tabId) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });
    
    // Switch views
    views.forEach(view => {
      if (view.id === tabId) {
        view.classList.add('active');
      } else {
        view.classList.remove('active');
      }
    });
    
    // Update header text
    switch (tabId) {
      case 'tab-overview':
        headerTitle.innerText = "Dashboard Overview";
        headerSubtitle.innerText = "Ringkasan Statistik dan KPI Pendidikan Nasional";
        renderOverviewTab();
        break;
      case 'tab-putus':
        headerTitle.innerText = "Analisis Putus Sekolah";
        headerSubtitle.innerText = "Peta Tingkat Putus Sekolah dan Perbandingan per Provinsi";
        renderPutusSekolahTab();
        break;
      case 'tab-partisipasi':
        headerTitle.innerText = "Partisipasi Pendidikan";
        headerSubtitle.innerText = "Rasio Anak Tidak Sekolah (ATS) Berdasarkan Kuintil Pengeluaran Ekonomi";
        renderPartisipasiTab();
        break;
      case 'tab-persebaran':
        headerTitle.innerText = "Persebaran Sekolah";
        headerSubtitle.innerText = "Peta Lokasi Fasilitas Sekolah SD, SMP, SMA/SMK Se-Indonesia";
        renderPersebaranTab();
        break;
      case 'tab-sosial':
        headerTitle.innerText = "Korelasi Sosial Ekonomi";
        headerSubtitle.innerText = "Hubungan Antara Kemiskinan, Pengangguran, dan Tingkat Penyelesaian Pendidikan";
        renderSosialEkonomiTab();
        break;
      case 'tab-about':
        headerTitle.innerText = "About Profil";
        headerSubtitle.innerText = "Profil Tim Pengembang Dashboard Business Intelligence";
        break;
    }
    
    // Trigger window resize event to redraw Leaflet map and ApexCharts
    window.dispatchEvent(new Event('resize'));
    
    // Close sidebar on mobile after clicking
    if (window.innerWidth <= 900) {
      sidebar.classList.remove('expanded');
    }
  };
  
  sidebarLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const tabId = link.closest('.sidebar-menu-item').dataset.tab;
      switchTab(tabId);
    });
  });
  
  // Mobile Sidebar Toggle
  sidebarToggle.addEventListener('click', () => {
    sidebar.classList.toggle('expanded');
  });

  // Destroy charts helper to prevent memory leak
  const destroyChart = (chartKey) => {
    if (activeCharts[chartKey]) {
      activeCharts[chartKey].destroy();
      delete activeCharts[chartKey];
    }
  };

  // Render Date on Badge
  const renderDate = () => {
    const d = new Date();
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('current-date').innerText = d.toLocaleDateString('id-ID', options);
  };
  renderDate();

  // =========================================================================
  // 1. OVERVIEW TAB
  // =========================================================================
  const renderOverviewTab = () => {
    const kpi = data.national_kpi;
    const list = data.provinces_list;
    
    // Update KPI values
    document.getElementById('ov-kpi-sekolah').innerText = formatNum(kpi.total_sekolah);
    document.getElementById('ov-kpi-siswa').innerText = formatNum(kpi.total_siswa);
    document.getElementById('ov-kpi-putus').innerText = formatNum(kpi.total_putus_sekolah);
    document.getElementById('ov-kpi-provinsi').innerText = formatNum(kpi.total_provinsi);
    
    // Calculate national dropout rate
    const nationalDORate = (kpi.total_putus_sekolah / kpi.total_siswa) * 100;
    document.getElementById('ov-dorate').innerText = `Rasio Putus Sekolah: ${formatRate(nationalDORate)}`;

    // Build National School Level Distribution chart from df3 city data aggregates
    let totalSD = 0, totalSMP = 0, totalSMA = 0;
    data.city_coordinates.forEach(c => {
      totalSD += c.sd;
      totalSMP += c.smp;
      totalSMA += c.sma;
    });
    
    destroyChart('overviewStageChart');
    const stageOptions = {
      series: [totalSD, totalSMP, totalSMA],
      chart: { type: 'donut', height: 260 },
      labels: ['SD / Sederajat', 'SMP / Sederajat', 'SMA / Sederajat'],
      colors: ['#3b82f6', '#10b981', '#f59e0b'],
      responsive: [{
        breakpoint: 480,
        options: { chart: { height: 200 }, legend: { position: 'bottom' } }
      }],
      legend: { position: 'bottom', fontFamily: 'Inter' },
      dataLabels: { enabled: true, formatter: val => val.toFixed(1) + '%' }
    };
    activeCharts['overviewStageChart'] = new ApexCharts(document.querySelector("#overview-stage-chart"), stageOptions);
    activeCharts['overviewStageChart'].render();

    // Build National School Status Chart (Negeri vs Swasta)
    let totalNegeri = 0, totalSwasta = 0;
    data.city_coordinates.forEach(c => {
      totalNegeri += c.negeri;
      totalSwasta += c.swasta;
    });
    
    destroyChart('overviewStatusChart');
    const statusOptions = {
      series: [totalNegeri, totalSwasta],
      chart: { type: 'pie', height: 260 },
      labels: ['Sekolah Negeri', 'Sekolah Swasta'],
      colors: ['#1d4ed8', '#93c5fd'],
      responsive: [{
        breakpoint: 480,
        options: { chart: { height: 200 }, legend: { position: 'bottom' } }
      }],
      legend: { position: 'bottom', fontFamily: 'Inter' },
      dataLabels: { enabled: true, formatter: val => val.toFixed(1) + '%' }
    };
    activeCharts['overviewStatusChart'] = new ApexCharts(document.querySelector("#overview-status-chart"), statusOptions);
    activeCharts['overviewStatusChart'].render();

    // National Classroom Conditions chart
    destroyChart('overviewRuangChart');
    const ruangOptions = {
      series: [{
        name: 'Jumlah Ruang Kelas',
        data: [kpi.ruang_baik, kpi.ruang_rusak_ringan, kpi.ruang_rusak_sedang, kpi.ruang_rusak_berat]
      }],
      chart: { type: 'bar', height: 260, toolbar: { show: false } },
      plotOptions: { bar: { horizontal: true, barHeight: '55%', borderRadius: 4 } },
      colors: ['#10b981', '#f59e0b', '#f97316', '#ef4444'],
      distributed: true,
      xaxis: {
        categories: ['Kondisi Baik', 'Rusak Ringan', 'Rusak Sedang', 'Rusak Berat'],
        labels: { formatter: val => formatNum(val) }
      },
      dataLabels: { enabled: false },
      tooltip: { y: { formatter: val => formatNum(val) + " kelas" } }
    };
    activeCharts['overviewRuangChart'] = new ApexCharts(document.querySelector("#overview-ruang-chart"), ruangOptions);
    activeCharts['overviewRuangChart'].render();

    // Write Overview Auto Insights
    const totalRuangRusak = kpi.ruang_rusak_ringan + kpi.ruang_rusak_sedang + kpi.ruang_rusak_berat;
    document.getElementById('overview-insights').innerHTML = `
      <p>Berdasarkan ringkasan data statistik pendidikan nasional:</p>
      <ul>
        <li>Terdapat <strong>${formatNum(kpi.total_sekolah)}</strong> sekolah aktif yang membina <strong>${formatNum(kpi.total_siswa)}</strong> siswa di seluruh Indonesia.</li>
        <li>Sebanyak <strong>${formatNum(kpi.total_putus_sekolah)}</strong> siswa tercatat putus sekolah di berbagai jenjang, menghasilkan rasio putus sekolah nasional sebesar <strong>${formatRate(nationalDORate)}</strong>.</li>
        <li>Rasio kepemilikan ijazah/kompetensi guru menunjukkan bahwa <strong>${formatPct(kpi.guru_s1_ratio)}</strong> guru telah memenuhi kualifikasi S1/Diploma IV, sementara <strong>${formatPct(100 - kpi.guru_s1_ratio)}</strong> sisanya di bawah S1.</li>
        <li>Dari sisi infrastruktur, sebanyak <strong>${formatNum(totalRuangRusak)}</strong> dari <strong>${formatNum(kpi.total_ruang)}</strong> ruang kelas (sekitar <strong>${formatPct(kpi.ruang_rusak_ratio)}</strong>) mengalami kerusakan (ringan, sedang, hingga berat) yang berpotensi memengaruhi kenyamanan proses belajar mengajar secara langsung.</li>
      </ul>
    `;
  };

  // =========================================================================
  // 2. PUTUS SEKOLAH TAB
  // =========================================================================
  let currentFilterProvince = "SEMUA PROVINSI";
  let tableSearchTerm = "";
  let tableSortColumn = "putus_sekolah";
  let tableSortOrder = "desc";
  let tableCurrentPage = 1;
  const tableRowsPerPage = 8;
  
  const renderPutusSekolahTab = () => {
    // Top 10 Dropouts chart
    const topData = data.top_10_dropout;
    destroyChart('putusTopChart');
    const topOptions = {
      series: [{
        name: 'Jumlah Putus Sekolah',
        data: topData.map(x => x.putus_sekolah)
      }],
      chart: { type: 'bar', height: 280, toolbar: { show: false } },
      plotOptions: { bar: { horizontal: false, columnWidth: '55%', borderRadius: 4 } },
      colors: ['#2563eb'],
      xaxis: {
        categories: topData.map(x => x.provinsi),
        labels: { rotate: -45, style: { fontSize: '10px' } }
      },
      yaxis: { labels: { formatter: val => formatNum(val) } },
      dataLabels: { enabled: false },
      tooltip: { y: { formatter: val => formatNum(val) + " anak" } }
    };
    activeCharts['putusTopChart'] = new ApexCharts(document.querySelector("#putus-top-chart"), topOptions);
    activeCharts['putusTopChart'].render();

    // Bottom 10 Dropouts chart
    const bottomData = data.bottom_10_dropout;
    destroyChart('putusBottomChart');
    const bottomOptions = {
      series: [{
        name: 'Jumlah Putus Sekolah',
        data: bottomData.map(x => x.putus_sekolah)
      }],
      chart: { type: 'bar', height: 280, toolbar: { show: false } },
      plotOptions: { bar: { horizontal: false, columnWidth: '55%', borderRadius: 4 } },
      colors: ['#10b981'],
      xaxis: {
        categories: bottomData.map(x => x.provinsi),
        labels: { rotate: -45, style: { fontSize: '10px' } }
      },
      yaxis: { labels: { formatter: val => formatNum(val) } },
      dataLabels: { enabled: false },
      tooltip: { y: { formatter: val => formatNum(val) + " anak" } }
    };
    activeCharts['putusBottomChart'] = new ApexCharts(document.querySelector("#putus-bottom-chart"), bottomOptions);
    activeCharts['putusBottomChart'].render();

    // Populate Province Select Filter
    const filterSelect = document.getElementById('province-filter');
    if (filterSelect.options.length <= 1) {
      filterSelect.innerHTML = '<option value="SEMUA PROVINSI">Semua Provinsi (Nasional)</option>';
      const sortedProvinces = data.provinces_list
        .map(x => x.provinsi)
        .filter(p => p !== 'LUAR NEGERI')
        .sort((a,b) => a.localeCompare(b));
      
      sortedProvinces.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p;
        opt.innerText = p;
        filterSelect.appendChild(opt);
      });
      
      filterSelect.addEventListener('change', (e) => {
        currentFilterProvince = e.target.value;
        tableCurrentPage = 1;
        updatePutusSekolahData();
      });
    }

    // Register search input listener
    const searchInput = document.getElementById('table-search');
    searchInput.removeEventListener('input', handleSearchInput); // Prevent double bindings
    searchInput.addEventListener('input', handleSearchInput);
    
    // Sort columns listener
    const tableHeaders = document.querySelectorAll('#putus-table th.sortable');
    tableHeaders.forEach(th => {
      th.removeEventListener('click', handleSortClick);
      th.addEventListener('click', handleSortClick);
    });

    updatePutusSekolahData();
  };

  const handleSearchInput = (e) => {
    tableSearchTerm = e.target.value.toLowerCase();
    tableCurrentPage = 1;
    updatePutusSekolahData();
  };

  const handleSortClick = (e) => {
    const th = e.target;
    const colName = th.dataset.column;
    
    if (tableSortColumn === colName) {
      tableSortOrder = tableSortOrder === 'asc' ? 'desc' : 'asc';
    } else {
      tableSortColumn = colName;
      tableSortOrder = 'desc'; // Default to desc on new column
    }
    
    // Update header arrow classes
    document.querySelectorAll('#putus-table th.sortable').forEach(header => {
      header.classList.remove('sort-asc', 'sort-desc');
    });
    th.classList.add(tableSortOrder === 'asc' ? 'sort-asc' : 'sort-desc');
    
    updatePutusSekolahData();
  };

  const updatePutusSekolahData = () => {
    // 1. Filter Data
    let filtered = [...data.provinces_list];
    
    if (currentFilterProvince !== "SEMUA PROVINSI") {
      filtered = filtered.filter(x => x.provinsi === currentFilterProvince);
    }
    
    if (tableSearchTerm) {
      filtered = filtered.filter(x => x.provinsi.toLowerCase().includes(tableSearchTerm));
    }
    
    // 2. Sort Data
    filtered.sort((a, b) => {
      let valA = a[tableSortColumn];
      let valB = b[tableSortColumn];
      
      if (typeof valA === 'string') {
        return tableSortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      } else {
        return tableSortOrder === 'asc' ? valA - valB : valB - valA;
      }
    });

    // 3. Update Detailed Panel Card (Fasilitas & Guru)
    const detailPanel = document.getElementById('province-detail-panel');
    if (currentFilterProvince === "SEMUA PROVINSI") {
      detailPanel.innerHTML = `
        <div class="card-header">
          <div class="card-title">Ringkasan Pendidikan Nasional</div>
        </div>
        <div class="info-row"><span class="info-label">Total Sekolah</span><span class="info-value">${formatNum(data.national_kpi.total_sekolah)}</span></div>
        <div class="info-row"><span class="info-label">Total Siswa</span><span class="info-value">${formatNum(data.national_kpi.total_siswa)}</span></div>
        <div class="info-row"><span class="info-label">Siswa Mengulang</span><span class="info-value">${formatNum(data.national_kpi.total_mengulang)}</span></div>
        <div class="info-row"><span class="info-label">Siswa Putus Sekolah</span><span class="info-value">${formatNum(data.national_kpi.total_putus_sekolah)}</span></div>
        
        <div style="margin-top: 20px;" class="stat-bar-container">
          <div class="stat-bar-label"><span>Kualifikasi Guru S1/DIV (${formatPct(data.national_kpi.guru_s1_ratio)})</span></div>
          <div class="stat-bar-wrapper"><div class="stat-bar-fill success" style="width: ${data.national_kpi.guru_s1_ratio}%;"></div></div>
        </div>
        <div class="stat-bar-container">
          <div class="stat-bar-label"><span>Kerusakan Ruang Kelas (${formatPct(data.national_kpi.ruang_rusak_ratio)})</span></div>
          <div class="stat-bar-wrapper"><div class="stat-bar-fill danger" style="width: ${data.national_kpi.ruang_rusak_ratio}%;"></div></div>
        </div>
      `;
    } else {
      const provData = data.provinces_list.find(x => x.provinsi === currentFilterProvince);
      if (provData) {
        const totalGuru = provData.guru_lt_s1 + provData.guru_ge_s1;
        const gRatio = totalGuru > 0 ? (provData.guru_ge_s1 / totalGuru) * 100 : 0;
        
        const totalR = provData.ruang_baik + provData.ruang_rusak_ringan + provData.ruang_rusak_sedang + provData.ruang_rusak_berat;
        const rRatio = totalR > 0 ? ((provData.ruang_rusak_ringan + provData.ruang_rusak_sedang + provData.ruang_rusak_berat) / totalR) * 100 : 0;
        
        detailPanel.innerHTML = `
          <div class="card-header">
            <div class="card-title">Profil Provinsi ${provData.provinsi}</div>
          </div>
          <div class="info-row"><span class="info-label">Total Sekolah</span><span class="info-value">${formatNum(provData.sekolah)}</span></div>
          <div class="info-row"><span class="info-label">Total Siswa</span><span class="info-value">${formatNum(provData.siswa)}</span></div>
          <div class="info-row"><span class="info-label">Siswa Mengulang</span><span class="info-value">${formatNum(provData.mengulang)}</span></div>
          <div class="info-row"><span class="info-label">Siswa Putus Sekolah</span><span class="info-value">${formatNum(provData.putus_sekolah)}</span></div>
          <div class="info-row"><span class="info-label">Rasio Putus Sekolah</span><span class="info-value">${formatRate(provData.dropout_rate)}</span></div>
          
          <div style="margin-top: 20px;" class="stat-bar-container">
            <div class="stat-bar-label"><span>Kualifikasi Guru S1/DIV (${formatPct(gRatio)})</span></div>
            <div class="stat-bar-wrapper"><div class="stat-bar-fill success" style="width: ${gRatio}%;"></div></div>
          </div>
          <div class="stat-bar-container">
            <div class="stat-bar-label"><span>Kerusakan Ruang Kelas (${formatPct(rRatio)})</span></div>
            <div class="stat-bar-wrapper"><div class="stat-bar-fill danger" style="width: ${rRatio}%;"></div></div>
          </div>
        `;
      }
    }

    // 4. Paginate Table
    const totalPages = Math.ceil(filtered.length / tableRowsPerPage);
    if (tableCurrentPage > totalPages) tableCurrentPage = Math.max(1, totalPages);
    
    const startIdx = (tableCurrentPage - 1) * tableRowsPerPage;
    const paginated = filtered.slice(startIdx, startIdx + tableRowsPerPage);
    
    // Render Table Rows
    const tbody = document.querySelector("#putus-table tbody");
    tbody.innerHTML = "";
    
    if (paginated.length === 0) {
      tbody.innerHTML = `<tr><td colspan="6" style="text-align: center; color: var(--text-muted);">Tidak ada data yang cocok</td></tr>`;
    } else {
      paginated.forEach((row, i) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${startIdx + i + 1}</strong></td>
          <td><strong>${row.provinsi}</strong></td>
          <td>${formatNum(row.sekolah)}</td>
          <td>${formatNum(row.siswa)}</td>
          <td><span class="badge badge-danger" style="font-size:0.8rem;">${formatNum(row.putus_sekolah)}</span></td>
          <td><strong>${formatRate(row.dropout_rate)}</strong></td>
        `;
        tbody.appendChild(tr);
      });
    }
    
    // Render Pagination Controls
    document.getElementById('table-info').innerText = `Menampilkan ${filtered.length > 0 ? startIdx + 1 : 0} sampai ${Math.min(startIdx + tableRowsPerPage, filtered.length)} dari ${filtered.length} provinsi`;
    
    const prevBtn = document.getElementById('btn-prev');
    const nextBtn = document.getElementById('btn-next');
    
    prevBtn.disabled = tableCurrentPage === 1;
    nextBtn.disabled = tableCurrentPage === totalPages || totalPages === 0;
    
    prevBtn.onclick = () => { if (tableCurrentPage > 1) { tableCurrentPage--; updatePutusSekolahData(); } };
    nextBtn.onclick = () => { if (tableCurrentPage < totalPages) { tableCurrentPage++; updatePutusSekolahData(); } };

    // Write Putus Sekolah Insights
    const topProv = data.top_10_dropout[0];
    const topRateProv = [...data.provinces_list].sort((a,b) => b.dropout_rate - a.dropout_rate)[0];
    const bottomRateProv = [...data.provinces_list].filter(x => x.siswa > 5000 && x.provinsi !== 'LUAR NEGERI').sort((a,b) => a.dropout_rate - b.dropout_rate)[0];
    
    document.getElementById('putus-insights').innerHTML = `
      <p>Berdasarkan pemetaan angka putus sekolah di Indonesia:</p>
      <ul>
        <li>Provinsi dengan jumlah siswa putus sekolah terbanyak adalah <strong>${topProv.provinsi}</strong> yaitu mencapai <strong>${formatNum(topProv.putus_sekolah)}</strong> siswa. Hal ini berbanding lurus dengan besarnya populasi penduduk dan sebaran sekolah di provinsi tersebut.</li>
        <li>Berdasarkan rasio/tingkat kerawanan, <strong>${topRateProv.provinsi}</strong> memiliki persentase tingkat putus sekolah tertinggi di Indonesia yaitu <strong>${formatRate(topRateProv.dropout_rate)}</strong>.</li>
        <li>Sebaliknya, untuk daerah dengan populasi siswa di atas 5.000 anak, tingkat putus sekolah terendah dipegang oleh <strong>${bottomRateProv.provinsi}</strong> yang mencatatkan rasio hanya <strong>${formatRate(bottomRateProv.dropout_rate)}</strong>.</li>
        <li>Tingginya angka siswa putus sekolah umumnya berjalan beriringan dengan tingkat kerusakan ruang kelas dan kurangnya jumlah guru berkualifikasi akademik S1 di wilayah-wilayah terpencil.</li>
      </ul>
    `;
  };

  // =========================================================================
  // 3. PARTISIPASI PENDIDIKAN TAB
  // =========================================================================
  const renderPartisipasiTab = () => {
    const qData = data.ats_quintiles;
    
    // Grouped Bar Chart
    destroyChart('partisipasiBarChart');
    const barOptions = {
      series: [
        { name: 'SD / Sederajat', data: qData.map(x => x.sd) },
        { name: 'SMP / Sederajat', data: qData.map(x => x.smp) },
        { name: 'SMA / Sederajat', data: qData.map(x => x.sma) }
      ],
      chart: { type: 'bar', height: 280, toolbar: { show: false } },
      plotOptions: { bar: { horizontal: false, columnWidth: '55%', borderRadius: 4 } },
      colors: ['#3b82f6', '#10b981', '#f59e0b'],
      xaxis: { categories: qData.map(x => x.kuintil) },
      yaxis: { title: { text: 'Persentase Anak Tidak Sekolah (ATS) %' }, labels: { formatter: val => val.toFixed(1) + '%' } },
      dataLabels: { enabled: false },
      tooltip: { y: { formatter: val => val.toFixed(2) + '%' } }
    };
    activeCharts['partisipasiBarChart'] = new ApexCharts(document.querySelector("#partisipasi-bar-chart"), barOptions);
    activeCharts['partisipasiBarChart'].render();

    // Line chart showing dropout trajectory across levels
    destroyChart('partisipasiLineChart');
    const lineOptions = {
      series: [
        { name: 'Kuintil 1 (Termiskin)', data: [qData[0].sd, qData[0].smp, qData[0].sma] },
        { name: 'Kuintil 3 (Menengah)', data: [qData[2].sd, qData[2].smp, qData[2].sma] },
        { name: 'Kuintil 5 (Terkaya)', data: [qData[4].sd, qData[4].smp, qData[4].sma] }
      ],
      chart: { type: 'line', height: 280, toolbar: { show: false } },
      colors: ['#ef4444', '#3b82f6', '#10b981'],
      stroke: { width: 3, curve: 'straight' },
      xaxis: { categories: ['SD / Sederajat', 'SMP / Sederajat', 'SMA / Sederajat'] },
      yaxis: { labels: { formatter: val => val.toFixed(1) + '%' } },
      markers: { size: 6 },
      dataLabels: { enabled: true, formatter: val => val.toFixed(1) + '%' },
      tooltip: { y: { formatter: val => val.toFixed(2) + '%' } }
    };
    activeCharts['partisipasiLineChart'] = new ApexCharts(document.querySelector("#partisipasi-line-chart"), lineOptions);
    activeCharts['partisipasiLineChart'].render();

    // Write Insights
    const k1 = qData[0];
    const k5 = qData[4];
    const k1RatioSma = (k1.sma / k5.sma).toFixed(1);
    
    document.getElementById('partisipasi-insights').innerHTML = `
      <p>Analisis partisipasi pendidikan berdasarkan status sosial ekonomi menunjukkan:</p>
      <ul>
        <li>Terdapat <strong>ketimpangan ekonomi yang sangat tajam</strong> pada angka Anak Tidak Sekolah (ATS). Pada seluruh jenjang pendidikan, kuintil ekonomi terendah (Kuintil 1 - Termiskin) selalu mencatatkan ATS yang jauh lebih tinggi dibanding kuintil teratas (Kuintil 5 - Terkaya).</li>
        <li>Di jenjang SMA/Sederajat, tingkat ATS pada kelompok termiskin menyentuh <strong>${formatPct(k1.sma)}</strong>, sementara kelompok terkaya hanya sebesar <strong>${formatPct(k5.sma)}</strong>. Anak dari keluarga miskin memiliki risiko tidak sekolah hingga <strong>${k1RatioSma} kali lipat lebih tinggi</strong> di jenjang pendidikan menengah.</li>
        <li>Terjadi <strong>penurunan drastis partisipasi sekolah (kenaikan angka ATS)</strong> seiring bertambahnya usia/jenjang pendidikan. Rata-rata ATS SD di bawah 1%, melesat hingga rata-rata 5-10% di SMP, dan melonjak tajam ke angka 14-30% di jenjang SMA. Ini menunjukkan transisi dari SMP ke SMA adalah masa kritis di mana banyak anak dari ekonomi lemah dipaksa putus sekolah untuk masuk ke pasar kerja.</li>
      </ul>
    `;
  };

  // =========================================================================
  // 4. PERSEBARAN SEKOLAH TAB
  // =========================================================================
  const renderPersebaranTab = () => {
    // 1. Map Initialization
    if (!mapInstance) {
      // Create Map centered in Indonesia
      mapInstance = L.map('leaflet-map').setView([-2.5, 118], 5);
      
      // Load OpenStreetMap tiles
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(mapInstance);
      
      // Add Legend Control
      const legend = L.control({ position: 'bottomleft' });
      legend.onAdd = function () {
        const div = L.DomUtil.create('div', 'map-legend');
        div.innerHTML = `
          <div class="legend-title">Kapasitas Sekolah (Kecamatan/Kota)</div>
          <div class="legend-item"><div class="legend-color" style="background: rgba(37,99,235,0.7)"></div><span>Banyak (> 1.000 sekolah)</span></div>
          <div class="legend-item"><div class="legend-color" style="background: rgba(59,130,246,0.7)"></div><span>Sedang (200 - 1.000 sekolah)</span></div>
          <div class="legend-item"><div class="legend-color" style="background: rgba(147,197,253,0.7)"></div><span>Sedikit (< 200 sekolah)</span></div>
        `;
        return div;
      };
      legend.addTo(mapInstance);
    }
    
    // Clear old markers
    mapMarkers.forEach(m => mapInstance.removeLayer(m));
    mapMarkers = [];

    // Add city/kabupaten circle markers
    data.city_coordinates.forEach(city => {
      // Determine color based on density
      let color = '#93c5fd';
      if (city.total_schools > 1000) {
        color = '#1d4ed8';
      } else if (city.total_schools > 200) {
        color = '#3b82f6';
      }
      
      // Calculate marker radius proportional to square root of schools count
      const radius = Math.max(3, Math.sqrt(city.total_schools) * 1.5);
      
      const marker = L.circleMarker([city.lat, city.lng], {
        radius: radius,
        fillColor: color,
        color: '#ffffff',
        weight: 1,
        opacity: 0.8,
        fillOpacity: 0.7
      });
      
      // Create Custom Popup
      const popupContent = `
        <div class="map-popup-header">${city.city}</div>
        <div class="map-popup-sub">Provinsi ${city.province}</div>
        <div><strong>Total Sekolah: ${formatNum(city.total_schools)}</strong></div>
        <div class="map-popup-grid">
          <div class="map-popup-item"><span class="map-popup-label">SD</span><span class="map-popup-value">${formatNum(city.sd)}</span></div>
          <div class="map-popup-item"><span class="map-popup-label">SMP</span><span class="map-popup-value">${formatNum(city.smp)}</span></div>
          <div class="map-popup-item"><span class="map-popup-label">SMA/SMK</span><span class="map-popup-value">${formatNum(city.sma)}</span></div>
          <div class="map-popup-item"><span class="map-popup-label">Negeri</span><span class="map-popup-value">${formatNum(city.negeri)}</span></div>
          <div class="map-popup-item"><span class="map-popup-label">Swasta</span><span class="map-popup-value">${formatNum(city.swasta)}</span></div>
        </div>
      `;
      
      marker.bindPopup(popupContent);
      marker.addTo(mapInstance);
      mapMarkers.push(marker);
    });

    // Handle map responsive sizing
    setTimeout(() => {
      mapInstance.invalidateSize();
    }, 200);

    // Initialise filter for Map Stats Table & Pie Chart
    const mapProvSelect = document.getElementById('map-province-filter');
    if (mapProvSelect.options.length <= 1) {
      mapProvSelect.innerHTML = '<option value="NASIONAL">Seluruh Indonesia (Nasional)</option>';
      const sortedProvinces = Object.keys(data.provincial_school_levels)
        .filter(p => p !== 'LUAR NEGERI' && p !== 'UNKNOWN')
        .sort((a,b) => a.localeCompare(b));
      
      sortedProvinces.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p;
        opt.innerText = p;
        mapProvSelect.appendChild(opt);
      });
      
      mapProvSelect.addEventListener('change', (e) => {
        updateMapStats(e.target.value);
      });
    }

    updateMapStats("NASIONAL");
  };

  const updateMapStats = (selectedProv) => {
    let totals = { sd: 0, smp: 0, sma: 0, negeri: 0, swasta: 0, total: 0 };
    
    if (selectedProv === "NASIONAL") {
      // Sum all provinces
      Object.keys(data.provincial_school_levels).forEach(p => {
        const item = data.provincial_school_levels[p];
        totals.sd += item.sd;
        totals.smp += item.smp;
        totals.sma += item.sma;
        totals.negeri += item.negeri;
        totals.swasta += item.swasta;
        totals.total += item.total;
      });
    } else {
      const item = data.provincial_school_levels[selectedProv];
      if (item) {
        totals = { ...item };
      }
    }

    // Update Text Detail Table
    document.getElementById('map-stat-total').innerText = formatNum(totals.total);
    document.getElementById('map-stat-sd').innerText = formatNum(totals.sd);
    document.getElementById('map-stat-smp').innerText = formatNum(totals.smp);
    document.getElementById('map-stat-sma').innerText = formatNum(totals.sma);
    
    // Calculate percentage ratios
    const negPct = totals.total > 0 ? (totals.negeri / totals.total) * 100 : 0;
    const swaSect = totals.total > 0 ? (totals.swasta / totals.total) * 100 : 0;
    document.getElementById('map-stat-negeri').innerText = `${formatNum(totals.negeri)} (${negPct.toFixed(1)}%)`;
    document.getElementById('map-stat-swasta').innerText = `${formatNum(totals.swasta)} (${swaSect.toFixed(1)}%)`;

    // Render Pie Chart
    destroyChart('persebaranStatusChart');
    const statusPieOptions = {
      series: [totals.negeri, totals.swasta],
      chart: { type: 'pie', height: 260 },
      labels: ['Negeri', 'Swasta'],
      colors: ['#2563eb', '#93c5fd'],
      legend: { position: 'bottom', fontFamily: 'Inter' },
      dataLabels: { enabled: true, formatter: val => val.toFixed(1) + '%' }
    };
    activeCharts['persebaranStatusChart'] = new ApexCharts(document.querySelector("#persebaran-status-chart"), statusPieOptions);
    activeCharts['persebaranStatusChart'].render();

    // Auto Insights for Map / School Distribution
    const totalJawa = (data.provincial_school_levels['JAWA BARAT']?.total || 0) + 
                      (data.provincial_school_levels['JAWA TENGAH']?.total || 0) + 
                      (data.provincial_school_levels['JAWA TIMUR']?.total || 0);
    
    let totalAll = 0;
    Object.keys(data.provincial_school_levels).forEach(p => { totalAll += data.provincial_school_levels[p].total; });
    const jawaPct = ((totalJawa / totalAll) * 100).toFixed(1);

    document.getElementById('persebaran-insights').innerHTML = `
      <p>Berdasarkan analisis persebaran spasial fasilitas pendidikan:</p>
      <ul>
        <li>Sekitar <strong>${jawaPct}%</strong> dari total keseluruhan institusi pendidikan di Indonesia terkonsentrasi di Pulau Jawa (Jawa Barat, Jawa Tengah, dan Jawa Timur). Hal ini memicu tantangan ketimpangan akses fasilitas fisik di luar pulau Jawa.</li>
        <li>Tingkat kepemilikan sekolah swasta di Indonesia secara rata-rata nasional mencapai <strong>${swaSect.toFixed(1)}%</strong>, didorong tingginya pendirian yayasan swasta di jenjang pendidikan menengah (SMP & SMA/SMK).</li>
        <li>Untuk Provinsi/Daerah terpilih: <strong>${selectedProv === 'NASIONAL' ? 'Secara Nasional' : selectedProv}</strong>, porsi sekolah berstatus Negeri tercatat sebesar <strong>${negPct.toFixed(1)}%</strong>, sementara Swasta memegang porsi <strong>${swaSect.toFixed(1)}%</strong>. Dominasi status ini menentukan arah subsidi operasional sekolah dan pemerataan bantuan pendidikan.</li>
      </ul>
    `;
  };

  // =========================================================================
  // 5. SOSIAL EKONOMI TAB
  // =========================================================================
  let currentSeProvince = "ACEH";

  const renderSosialEkonomiTab = () => {
    // Populate Province Select for Social Economics
    const seProvSelect = document.getElementById('se-province-filter');
    if (seProvSelect.options.length <= 1) {
      seProvSelect.innerHTML = "";
      const sortedProvinces = Object.keys(data.socioeconomic_data)
        .filter(p => p !== 'LUAR NEGERI' && p !== 'UNKNOWN' && p !== 'INDONESIA')
        .sort((a,b) => a.localeCompare(b));
      
      sortedProvinces.forEach(p => {
        const opt = document.createElement('option');
        opt.value = p;
        opt.innerText = p;
        seProvSelect.appendChild(opt);
      });
      
      seProvSelect.addEventListener('change', (e) => {
        currentSeProvince = e.target.value;
        updateSosialEkonomiStats();
      });
    }

    updateSosialEkonomiStats();
  };

  const updateSosialEkonomiStats = () => {
    const provHistory = data.socioeconomic_data[currentSeProvince] || [];
    
    // Sort history by year
    const sortedHistory = [...provHistory].sort((a,b) => a.year - b.year);
    
    const years = sortedHistory.map(x => x.year);
    const unemp = sortedHistory.map(x => x.pengangguran);
    const poverty = sortedHistory.map(x => x.kemiskinan);
    const sdComp = sortedHistory.map(x => x.penyelesaian_sd);
    const smpComp = sortedHistory.map(x => x.penyelesaian_smp);
    const smaComp = sortedHistory.map(x => x.penyelesaian_sma);

    // Update KPI metrics box on the page (Latest year is 2022)
    const latestData = sortedHistory.find(x => x.year === 2022) || sortedHistory[sortedHistory.length - 1] || {};
    
    document.getElementById('se-val-poverty').innerText = formatPct(latestData.kemiskinan);
    document.getElementById('se-val-unemployment').innerText = formatPct(latestData.pengangguran);
    document.getElementById('se-val-completion').innerText = formatPct(latestData.penyelesaian_sma);

    // Line chart showing socio-economic variables over time
    destroyChart('seTrendChart');
    const trendOptions = {
      series: [
        { name: 'Kemiskinan (%)', type: 'line', data: poverty },
        { name: 'Pengangguran Terbuka (%)', type: 'line', data: unemp },
        { name: 'Penyelesaian SMA (%)', type: 'line', data: smaComp },
        { name: 'Penyelesaian SMP (%)', type: 'line', data: smpComp }
      ],
      chart: { type: 'line', height: 320, toolbar: { show: false } },
      stroke: { width: [3, 3, 4, 2], curve: 'smooth', dashArray: [0, 0, 0, 4] },
      colors: ['#ef4444', '#f59e0b', '#2563eb', '#10b981'],
      xaxis: { categories: years },
      yaxis: { labels: { formatter: val => val ? val.toFixed(1) + '%' : '-' } },
      markers: { size: 4 },
      tooltip: { y: { formatter: val => val ? val.toFixed(2) + '%' : '-' } },
      legend: { position: 'bottom', fontFamily: 'Inter' }
    };
    activeCharts['seTrendChart'] = new ApexCharts(document.querySelector("#se-trend-chart"), trendOptions);
    activeCharts['seTrendChart'].render();

    // Cross-provincial Correlation scatter/bar calculation (Year 2022)
    // We want to show a small summary table or analysis card showing correlation coefficient
    const provincesList = Object.keys(data.socioeconomic_data).filter(p => p !== 'LUAR NEGERI' && p !== 'UNKNOWN' && p !== 'INDONESIA');
    
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0, sumY2 = 0, n = 0;
    
    provincesList.forEach(p => {
      const pHist = data.socioeconomic_data[p] || [];
      const item2022 = pHist.find(x => x.year === 2022);
      if (item2022 && item2022.kemiskinan !== null && item2022.penyelesaian_sma !== null) {
        const x = item2022.kemiskinan;
        const y = item2022.penyelesaian_sma;
        sumX += x;
        sumY += y;
        sumXY += x * y;
        sumX2 += x * x;
        sumY2 += y * y;
        n++;
      }
    });

    // Pearson correlation coefficient formula
    const num = (n * sumXY) - (sumX * sumY);
    const den = Math.sqrt(((n * sumX2) - (sumX * sumX)) * ((n * sumY2) - (sumY * sumY)));
    const correlation = den !== 0 ? num / den : 0;
    
    document.getElementById('se-correlation-coeff').innerText = correlation.toFixed(3);
    
    let corrStrength = "Lemah";
    let corrDirection = "Positif";
    if (Math.abs(correlation) > 0.7) corrStrength = "Sangat Kuat";
    else if (Math.abs(correlation) > 0.5) corrStrength = "Sedang / Cukup";
    
    if (correlation < 0) corrDirection = "Negatif (Berlawanan Arah)";
    
    document.getElementById('se-correlation-strength').innerText = `${corrStrength} (${corrDirection})`;

    // Write Socioeconomic Insights
    document.getElementById('se-insights').innerHTML = `
      <p>Analisis temporal indikator sosial ekonomi di Provinsi <strong>${currentSeProvince}</strong> menunjukkan:</p>
      <ul>
        <li>Terdapat <strong>korelasi negatif yang kuat (${correlation.toFixed(2)})</strong> secara nasional antara tingkat kemiskinan dan tingkat penyelesaian pendidikan menengah (SMA). Daerah dengan persentase penduduk miskin yang tinggi cenderung mencatatkan tingkat penyelesaian SMA yang lebih rendah.</li>
        <li>Di Provinsi <strong>${currentSeProvince}</strong>, pada tahun 2022 tercatat tingkat kemiskinan sebesar <strong>${formatPct(latestData.kemiskinan)}</strong> dan tingkat pengangguran terbuka sebesar <strong>${formatPct(latestData.pengangguran)}</strong>.</li>
        <li>Tingkat penyelesaian pendidikan dasar (SD) di provinsi ini adalah <strong>${latestData.penyelesaian_sd ? formatPct(latestData.penyelesaian_sd) : '-'}</strong>, menurun di tingkat SMP menjadi <strong>${latestData.penyelesaian_smp ? formatPct(latestData.penyelesaian_smp) : '-'}</strong>, dan mencapai titik terendah pada tingkat SMA dengan hanya <strong>${latestData.penyelesaian_sma ? formatPct(latestData.penyelesaian_sma) : '-'}</strong> penduduk yang berhasil menamatkannya.</li>
        <li>Ini membuktikan desakan faktor ekonomi keluarga (kemiskinan) memaksa anak usia sekolah di tingkat menengah atas untuk memprioritaskan mencari nafkah dibanding melanjutkan pendidikan ke jenjang SMA.</li>
      </ul>
    `;
  };

  // Initialise Overview Page
  switchTab('tab-overview');
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDashboard);
} else {
  initDashboard();
}
