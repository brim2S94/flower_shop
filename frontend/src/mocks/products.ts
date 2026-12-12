import powder from '@/assets/products/powder.png'
import morning from '@/assets/products/morning.png'
import velvet from '@/assets/products/velvet.png'
import cloud from '@/assets/products/cloud.png'
import snow from '@/assets/products/snow.png'
import peach from '@/assets/products/peach.png'
import blush from '@/assets/products/blush.png'
import lemon from '@/assets/products/lemon.png'
import lilac from '@/assets/products/lilac.png'
import april from '@/assets/products/april.png'
import meadow from '@/assets/products/meadow.png'
import sunset from '@/assets/products/sunset.png'
import monstera from '@/assets/products/monstera.png'
import ficus from '@/assets/products/ficus.png'
import haworthia from '@/assets/products/haworthia.png'
import orchid from '@/assets/products/orchid.png'

export const products = [
    {
        id: 'powder',
        name: 'Пудра',
        category: 'Сборные букеты',
        price: 4590,
        description: 'Розовые пионы, кремовые розы и веточки эвкалипта.',
        image: powder,
    },
    {
        id: 'morning',
        name: 'Весеннее утро',
        category: 'Тюльпаны',
        price: 1790,
        description: '15 белых и розовых тюльпанов.',
        image: morning,
    },
    {
        id: 'velvet',
        name: 'Бархат',
        category: 'Розы',
        price: 2990,
        description: '15 бордовых роз в матовой упаковке.',
        image: velvet,
    },
    {
        id: 'cloud',
        name: 'Облако',
        category: 'Сборные букеты',
        price: 2790,
        description: 'Голубая гортензия с белой эустомой и гипсофилой.',
        image: cloud,
    },
    {
        id: 'snow',
        name: 'Первый снег',
        category: 'Розы',
        price: 3950,
        description: '21 белая роза с веточками эвкалипта.',
        image: snow,
    },
    {
        id: 'peach',
        name: 'Персиковый сад',
        category: 'Розы',
        price: 1850,
        description: '7 персиковых кустовых роз в крафтовой бумаге.',
        image: peach,
    },
    {
        id: 'blush',
        name: 'Румянец',
        category: 'Розы',
        price: 2450,
        description: '11 нежно-розовых роз с атласной лентой.',
        image: blush,
    },
    {
        id: 'lemon',
        name: 'Лимонад',
        category: 'Тюльпаны',
        price: 1390,
        description: '11 жёлтых тюльпанов с зелёной лентой.',
        image: lemon,
    },
    {
        id: 'lilac',
        name: 'Сиреневый вечер',
        category: 'Тюльпаны',
        price: 2190,
        description: '17 лиловых тюльпанов в светлой упаковке.',
        image: lilac,
    },
    {
        id: 'april',
        name: 'Апрель',
        category: 'Тюльпаны',
        price: 3290,
        description: '25 махровых тюльпанов коралловых оттенков.',
        image: april,
    },
    {
        id: 'meadow',
        name: 'Летний луг',
        category: 'Сборные букеты',
        price: 1590,
        description: 'Ромашки, васильки и зелень в крафтовой бумаге.',
        image: meadow,
    },
    {
        id: 'sunset',
        name: 'Медовый закат',
        category: 'Сборные букеты',
        price: 3490,
        description: 'Подсолнухи, оранжевые герберы и солидаго.',
        image: sunset,
    },
    {
        id: 'monstera',
        name: 'Монстера',
        category: 'Комнатные растения',
        price: 3200,
        description: 'Монстера делициоза высотой 50 см в горшке диаметром 17 см.',
        image: monstera,
    },
    {
        id: 'ficus',
        name: 'Фикус Робуста',
        category: 'Комнатные растения',
        price: 2100,
        description: 'Каучуконосный фикус с крупными глянцевыми листьями.',
        image: ficus,
    },
    {
        id: 'haworthia',
        name: 'Хавортия',
        category: 'Комнатные растения',
        price: 590,
        description: 'Миниатюрный суккулент в керамическом кашпо.',
        image: haworthia,
    },
    {
        id: 'orchid',
        name: 'Орхидея',
        category: 'Комнатные растения',
        price: 2650,
        description: 'Белый фаленопсис с двумя цветоносами.',
        image: orchid,
    },
]

export type Product = (typeof products)[number]
