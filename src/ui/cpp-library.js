const words = (text) => text.trim().split(/\s+/);
// Names ending in "()" take no arguments; "(" names take some. Order sets priority after "." or "->".
export const CPP_MEMBERS = words(`
  push_back( size() begin() end() first second insert( erase( find( count( push( pop() top()
  front() back() empty() pop_back() emplace_back( clear() resize( lower_bound( upper_bound(
  rbegin() rend() assign( substr( length() emplace( push_front( pop_front() emplace_front( reserve(
  contains( append( at( swap( c_str() data() fill( replace( rfind( find_first_of( find_last_of(
  find_first_not_of( find_last_not_of( compare( starts_with( ends_with( equal_range( extract(
  merge( splice( reverse() sort() unique() remove( remove_if( cbegin() cend() capacity()
  shrink_to_fit() max_size() test( set( reset( flip( any() all() none() to_string() to_ulong()
  to_ullong() str() get() ignore() peek() tie( precision( setf( flush() good() eof() fail()
  open( close() has_value() value() value_or( time_since_epoch() real() imag() key_comp() npos
`);
export const CPP_FUNCTIONS = words(`
  sort( stable_sort( partial_sort( nth_element( is_sorted( reverse( rotate( unique( shuffle(
  lower_bound( upper_bound( binary_search( equal_range( max( min( minmax( clamp( max_element(
  min_element( minmax_element( next_permutation( prev_permutation( accumulate( partial_sum(
  adjacent_difference( inner_product( reduce( iota( gcd( lcm( midpoint( fill( fill_n( copy( copy_n(
  copy_if( move( forward( swap( iter_swap( transform( generate( for_each( count( count_if( find(
  find_if( find_if_not( find_first_of( adjacent_find( search( mismatch( equal( all_of( any_of(
  none_of( remove( remove_if( replace( replace_if( partition( stable_partition( merge(
  inplace_merge( includes( set_union( set_intersection( set_difference( set_symmetric_difference(
  make_heap( push_heap( pop_heap( sort_heap( lexicographical_compare( make_pair( make_tuple( tie(
  get( next( prev( advance( distance( begin( end( rbegin( rend( size( ssize( back_inserter(
  front_inserter( inserter( make_unique( make_shared( abs( fabs( sqrt( sqrtl( cbrt( pow( exp( log(
  log2( log10( sin( cos( tan( asin( acos( atan( atan2( hypot( floor( ceil( round( llround( trunc(
  fmod( popcount( countl_zero( countr_zero( countl_one( countr_one( bit_width( bit_ceil( bit_floor(
  has_single_bit( __builtin_popcount( __builtin_popcountll( __builtin_clz( __builtin_clzll(
  __builtin_ctz( __builtin_ctzll( __builtin_parity( __gcd( __lg( to_string( stoi( stol( stoll(
  stoull( stod( stold( getline( setprecision( setw( setfill( scanf( printf( puts( putchar( getchar()
  sscanf( sprintf( memset( memcpy( memmove( memcmp( strlen( strcmp( strcpy( isdigit( isalpha(
  isalnum( isupper( islower( isspace( ispunct( toupper( tolower( assert( exit( abort() rand() srand(
  time( clock() sync_with_stdio( freopen( uniform_int_distribution uniform_real_distribution
  steady_clock high_resolution_clock chrono now()
`);
export const CPP_TYPES = words(`
  vector string pair map set unordered_map unordered_set multimap multiset priority_queue queue
  stack deque array bitset list forward_list tuple optional variant function string_view span
  complex less greater equal_to plus minus multiplies hash numeric_limits initializer_list
  unique_ptr shared_ptr stringstream istringstream ostringstream istream ostream ifstream ofstream
  mt19937 mt19937_64 random_device size_t ptrdiff_t int8_t int16_t int32_t int64_t uint8_t uint16_t
  uint32_t uint64_t intmax_t uintmax_t __int128 ios ios_base ranges views numbers
`);
export const CPP_CONSTANTS = words(`
  cin cout cerr clog endl fixed scientific hex oct dec boolalpha ws nullopt nullptr true false NULL
  INT_MAX INT_MIN LLONG_MAX LLONG_MIN UINT_MAX ULLONG_MAX LONG_MAX LONG_MIN CHAR_BIT SHRT_MAX
  DBL_MAX DBL_MIN DBL_EPSILON M_PI M_E EOF RAND_MAX stdin stdout stderr CLOCKS_PER_SEC
`);
export const CPP_KEYWORDS = words(`
  alignas alignof asm auto bool break case catch char char8_t char16_t char32_t class concept const
  consteval constexpr constinit const_cast continue decltype default delete do double dynamic_cast
  else enum explicit export extern final float for friend goto if inline int long mutable namespace
  new noexcept operator override private protected public register reinterpret_cast requires return
  short signed sizeof static static_assert static_cast std struct switch template this thread_local
  throw try typedef typeid typename union unsigned using virtual void volatile wchar_t while
`);
export const CPP_SNIPPETS = [
  ['fori', 'for (int ${1:i} = 0; ${1} < ${2:n}; ${1}++) {\n\t${0}\n}', 'loop 0 to n - 1'],
  ['forr', 'for (int ${1:i} = ${2:n} - 1; ${1} >= 0; ${1}--) {\n\t${0}\n}', 'loop n - 1 to 0'],
  ['fore', 'for (auto &${1:x} : ${2:a}) {\n\t${0}\n}', 'loop over a container'],
  ['tests', 'int ${1:t};\ncin >> ${1};\nwhile (${1}--) {\n\t${0}\n}', 'multiple test cases'],
].map(([name, code, detail]) => ({ name, code, detail }));
